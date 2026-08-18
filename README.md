# 噜噜学习陪伴

一个治愈系的学习监督与专注空间 MVP。

## 本地运行

```bash
npm install
npm run dev
```

## 在线访问

项目已配置 GitHub Pages 自动部署。推送到 `main` 后，网站地址为：

https://xiangningdi92-creator.github.io/git111/

第一次部署前，请在 GitHub 仓库的 `Settings` -> `Pages` 中，将 `Source` 设置为 `GitHub Actions`。

当前版本包含：

- 专注 / 休息计时与本地任务清单
- 摄像头和屏幕分享授权入口
- 本地生成的白噪音
- 温和的弹幕式提醒演示
- 手机端和 PC 端响应式布局

屏幕识别目前保留为前端能力入口。后续可以把 `getDisplayMedia` 得到的视频流交给本地视觉模型或可信后端分类器，输出“学习中 / 不确定 / 可能分心”三态，再接入提醒策略。
