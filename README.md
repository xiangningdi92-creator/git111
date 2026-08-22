# LULU Avatar Lab

面向 TikTok LIVE 的俄语实时对话数字人 MVP，并保留原有学习陪伴页：

- `/`、`/avatar`：俄语 3D 数字人工作台。
- `/?mode=broadcast`、`/avatar?mode=broadcast`：独立 9:16 直播输出页。
- `/study`：原有的学习陪伴页。

## 本地运行

```bash
npm install
npm run dev
```

打开本地地址后：

- 数字人工作台：`http://localhost:5173/`
- 直播输出：`http://localhost:5173/?mode=broadcast`
- 学习页：`http://localhost:5173/study`

构建检查：

```bash
npm run build
```

## GitHub Pages

项目已配置 GitHub Actions 自动部署。推送到 `main` 后，网站地址为：

<https://xiangningdi92-creator.github.io/git111/>

第一次部署前，请在 GitHub 仓库的 `Settings` -> `Pages` 中，将 `Source` 设置为 `GitHub Actions`。

GitHub Pages 下的入口：

- <https://xiangningdi92-creator.github.io/git111/>
- <https://xiangningdi92-creator.github.io/git111/?mode=broadcast>
- <https://xiangningdi92-creator.github.io/git111/study>

## 学习陪伴页

当前学习页支持：

- 专注 / 休息计时与本地任务清单
- 今日专注时长和完成进度统计
- 浏览器本地生成的白噪音
- 摄像头和屏幕共享授权入口
- 温和的弹幕式提醒演示
- 手动暂停监督、提醒开关和提醒冷却时间设置
- 手机端与 PC 端响应式布局
- 可安装为 PWA

摄像头和屏幕原始数据默认不保存、不上传。当前视觉识别仍是前端授权入口，尚未接入真实的本地视觉模型；后续可以输出 `focused`、`uncertain`、`distracted`、`paused` 等状态，再由提醒策略决定是否提示。

## 数字人工作台

默认使用浏览器能力做演示：

- ASR：`SpeechRecognition` / `webkitSpeechRecognition`，语言为 `ru-RU`
- TTS：浏览器 `speechSynthesis`，从系统俄语声音中选择
- LLM：内置 Demo adapter；可在设置中切换 OpenAI-compatible `/chat/completions`
- Avatar：程序化 Three.js / React Three Fiber 角色，使用状态驱动的口型和呼吸动画
- MuseTalk：预留为未来可替换的 2D `AvatarRenderer`，当前 3D Avatar 不依赖 MuseTalk

第一版不直接连接 TikTok 服务端推流。启动页面后，在工作台打开 9:16 输出窗口，再在 TikTok LIVE Studio 或 OBS 中选择窗口捕获。当前版本是彩排和画面输出 MVP，没有接入 TikTok 评论、礼物事件或服务端 RTMP 推流。

## 本机单 GPU 建议

目标环境为 RTX 4060 Laptop GPU、约 8 GB VRAM、Intel Core i7-13650HX。适合单路 3D 渲染和轻量推理。真实 ASR、LLM、TTS、MuseTalk 服务接入后，建议只让其中一个重模型常驻本地 GPU，其余模块使用云端或 CPU / 独立进程。

浏览器端 API Key 只适合本地开发。生产部署应把 LLM、ASR、TTS 凭据放到后端服务，并通过 WebSocket / WebRTC 向前端推送状态。
