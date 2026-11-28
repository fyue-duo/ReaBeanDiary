Component({
  data: {
    selected: 0,
    list: [
      {
        pagePath: "/pages/index/index",
        text: "首页",
        icon: "🏠"
      },
      {
        pagePath: "/pages/calendar/calendar",
        text: "日历",
        icon: "🗓️"
      },
      {
        pagePath: "/pages/editor-form/editor-form",
        text: "写日记",
        icon: "✏️",
        // 写日记不是 tab 页，用 navigateTo 打开，方便传参和返回
        isAction: true
      },
      {
        pagePath: "/pages/stats/stats",
        text: "统计",
        icon: "📊"
      },
      {
        pagePath: "/pages/settings/settings",
        text: "我的",
        icon: "🌷"
      }
    ]
  },

  lifetimes: {
    attached() {
      this.updateSelected();
    }
  },

  pageLifetimes: {
    show() {
      this.updateSelected();
    }
  },

  methods: {
    updateSelected() {
      const pages = getCurrentPages();

      if (!pages.length) return;

      const currentPage = pages[pages.length - 1];
      const currentPath = "/" + currentPage.route;

      const index = this.data.list.findIndex(
        item => item.pagePath === currentPath
      );

      if (index !== -1) {
        this.setData({
          selected: index
        });
      }
    },

    setSelected(index) {
      this.setData({
        selected: index
      });
    },

    onTabTap(e) {
      const index = Number(e.currentTarget.dataset.index);
      const item = this.data.list[index];

      if (!item) return;

      // 「写日记」不是 tab 页，用 navigateTo 打开
      if (item.isAction) {
        wx.navigateTo({
          url: item.pagePath,
          fail(err) {
            console.error("打开写日记页失败：", err);
          }
        });
        return;
      }

      if (index === this.data.selected) return;

      wx.switchTab({
        url: item.pagePath,
        fail(err) {
          console.error("底部导航跳转失败：", err);
        }
      });
    }
  }
});