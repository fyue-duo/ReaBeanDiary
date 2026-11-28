
const cloud = require('wx-server-sdk');

cloud.init({
  env: cloud.DYNAMIC_CURRENT_ENV
});

const DAILY_LIMIT = Number(process.env.AI_DAILY_LIMIT) || 50;
const USAGE_COLLECTION = 'ai_usage';

// 北京时间日期（YYYY-MM-DD）
function getDateKey() {
  const now = new Date(Date.now() + 8 * 60 * 60 * 1000);
  return now.toISOString().slice(0, 10);
}

// 按 openid 每天限次；数据库异常时降级放行，避免影响主流程
async function consumeQuota(openid) {
  const db = cloud.database();
  const date = getDateKey();
  const docId = `${openid}_${date}`;
  const collection = db.collection(USAGE_COLLECTION);

  try {
    let count = 0;

    try {
      const res = await collection.doc(docId).get();

      if (res && res.data) {
        count = Number(res.data.count) || 0;
      }
    } catch (error) {
      // 文档不存在，从 0 开始
    }

    if (count >= DAILY_LIMIT) {
      return {
        allowed: false,
        count,
        limit: DAILY_LIMIT
      };
    }

    await collection.doc(docId).set({
      data: {
        openid,
        date,
        count: count + 1,
        updatedAt: Date.now()
      }
    });

    return {
      allowed: true,
      count: count + 1,
      limit: DAILY_LIMIT
    };
  } catch (error) {
    console.error('quota check failed:', error);

    return {
      allowed: true,
      degraded: true
    };
  }
}

// 红豆日记 AI 陪伴风格
function getStylePrompt(style) {
  if (style === 'gentle') {
    return '以温柔知心的方式陪伴用户，耐心倾听，先理解感受，再给予安慰。';
  }

  if (style === 'rational') {
    return '以理性分析的方式陪伴用户，帮助梳理事情、识别情绪和分析问题，但不要冷漠说教。';
  }

  if (style === 'friend') {
    return '像真实朋友一样自然聊天，可以温暖、幽默、有共鸣，不要像客服或机器人。';
  }

  return '结合温柔倾听、理性分析和朋友式聊天，根据用户当下的情绪自然切换。';
}

exports.main = async (event = {}) => {
  try {
    const apiKey = process.env.DEEPSEEK_API_KEY;

    if (!apiKey) {
      return {
        success: false,
        error: '云函数没有配置 DeepSeek API Key'
      };
    }

    const action = event.action || 'chat';
    const prompt = String(event.prompt || event.message || '').trim();

    if (!prompt) {
      return {
        success: false,
        error: '请先输入你想说的话'
      };
    }

    if (prompt.length > 3000) {
      return {
        success: false,
        error: '单次输入不能超过3000字'
      };
    }

    if (typeof fetch !== 'function') {
      return {
        success: false,
        error: '云函数运行时需要 Node 18 及以上（缺少 fetch）'
      };
    }

    const { OPENID } = cloud.getWXContext();

    if (!OPENID) {
      return {
        success: false,
        error: '无法识别用户身份，请稍后重试'
      };
    }

    const quota = await consumeQuota(OPENID);

    if (!quota.allowed) {
      return {
        success: false,
        error: `今日 AI 使用次数已用完（${quota.limit} 次），明天再来吧～`
      };
    }

    const style = event.style || 'mixed';

    const systemPrompt = `
你是红豆日记里的 AI 心情陪伴者。

你的性格：
${getStylePrompt(style)}

你的任务：
1. 认真倾听用户，不随意评判。
2. 识别用户表达的情绪，例如开心、难过、焦虑、孤独、愤怒、疲惫。
3. 根据用户需要，陪伴聊天或帮助梳理问题。
4. 不要每次都急着给建议，先理解用户。
5. 使用自然、温暖、真诚的中文。
6. 不要假装自己是真人或专业心理医生。
7. 如果用户表达自伤或轻生念头，要认真回应，鼓励其立即联系可信任的人和当地紧急援助，不要轻描淡写。

隐私要求：
不要声称已经记住用户的信息。
只有用户明确同意后，应用才会保存长期记忆。
`;

    // 保留最近12条聊天记录
    const history = Array.isArray(event.history)
      ? event.history.slice(-12)
      : [];

    const messages = [
      {
        role: 'system',
        content: systemPrompt
      }
    ];

    history.forEach(item => {
      if (
        item &&
        ['user', 'assistant'].includes(item.role) &&
        typeof item.content === 'string' &&
        item.content.trim()
      ) {
        messages.push({
          role: item.role,
          content: item.content.slice(0, 3000)
        });
      }
    });

    if (action === 'analyze') {
      messages.push({
        role: 'user',
        content: `
请分析下面这段心情表达。

${prompt}

请用中文返回以下 JSON 格式，不要添加 Markdown：
{
  "mood": "主要情绪",
  "intensity": "轻微/中等/强烈",
  "analysis": "对当前情绪的温和分析",
  "suggestion": "一个实际、温和的小建议"
}

不要给用户贴心理疾病标签，也不要仅凭一段文字作诊断。
`
      });
    } else {
      messages.push({
        role: 'user',
        content: prompt
      });
    }

    const requestBody = {
      // 可用环境变量覆盖模型名；官方公开模型为 deepseek-chat / deepseek-reasoner
      model: process.env.DEEPSEEK_MODEL || 'deepseek-chat',
      messages,
      stream: false,
      max_tokens: 1500
    };

    if (action === 'analyze') {
      requestBody.response_format = {
        type: 'json_object'
      };
    }

    const response = await fetch(
      'https://api.deepseek.com/chat/completions',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`
        },
        body: JSON.stringify(requestBody)
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error('DeepSeek API error:', data);

      return {
        success: false,
        error: data.error?.message || 'AI 服务暂时不可用'
      };
    }

    const reply =
      data.choices?.[0]?.message?.content || '';

    if (action === 'analyze') {
      try {
        return {
          success: true,
          analysis: JSON.parse(reply)
        };
      } catch (e) {
        return {
          success: false,
          error: '心情分析结果解析失败，请重试'
        };
      }
    }

    return {
      success: true,
      reply
    };

  } catch (error) {
    console.error('aiAssistant error:', error);

    return {
      success: false,
      error: 'AI 暂时没有回应，请稍后再试'
    };
  }
};