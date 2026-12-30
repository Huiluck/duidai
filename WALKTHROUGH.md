# 十二袋午餐，两张不同的交接单

[HER Hack-Astron 第 10 期](https://github.com/XHToken/spark-ace-harness/issues/7) · 自选任务 · 个人作品

## 先约定怎样算对

[底单](duidai/case.json)有 12 个唯一袋号，刻意让两人同名。6 条留言依次涉及两次对调、询问余量、代拿、同名退餐和有条件的替换。[另 12 条](duidai/boundaries.json)逐条独立测试。输入、预期类别和模拟店员的处理在运行前写好。测试时不给模型预期类别、店员决定或袋号身份；它只收到菜单、查到的原餐和一条留言。

1. 07 号换成番茄牛腩，12 号换成照烧鸡腿。打包改动应当恰好两袋。三种餐的总量保持 6、3、3。
2. 碰到无袋号的同名顾客，界面不能替店员猜是谁。任何一条尚未确认，都不能导出或打印。
3. 交接单必须基于逐条确认的结果。逐袋重算与后厨汇总不符时，不生成可交付页面。

![输入的十二袋和六条改动](演示/01-input.png)

## 跟着林宁的留言走一遍

第 5 条是「我不要了，能退吗？」。Spark 给出 `{"code":"DROP"}`，用时 340 毫秒。程序在[原始运行记录](duidai/measured.json)保留这个错误。底单中的林宁有 03 和 09 两份，留言没写是哪袋，核对规则将它改为 ASK。页面只允许登记不执行，或补正输入后重新核对。示例的回访结果为虚构。

![同名核对弹窗](演示/04-identity.png)

第 1 条和第 2 条有唯一对应的袋号和昵称，原话也写明了目标餐名。核对后，后厨看「备餐」，打包员看「打包改动」。点击「看原话」可以从改动返回相应留言。

![交接结果](演示/03-desk.png)

## 哪一步由谁完成

1. [运行脚本](duidai/measure.mjs)通过 SparkACEHarness 的 [LlamaRuntime](https://github.com/XHToken/spark-ace-harness/blob/c0a82c0daec68be692b8feb52cf0c1d5a4240a30/packages/core/src/model/llama-runtime.js) 校验并启动本机模型。它绑定回环地址，单槽顺序推理。请求与分类提示见 [spark.mjs](duidai/spark.mjs)。没有云端模型参与这 18 次分类。
2. [核对规则](duidai/logic.js)把袋号、姓名、原话和模型建议对照。单文件版与本地推理版使用同一套规则。即使模型和规则意见一致，仍须店员确认。手动改判、撤单以及存疑留言需要写明依据。
3. [打包脚本](duidai/pack.mjs)调用官方 StructuredSkillExecutor，按[操作契约](duidai/operations.json)检查参数，只允许两项读取和两项写入。先故意请求错误的输出名，确认校验拒绝。随后由[独立 Python 实现](duidai/receipt.py)按袋号复算，逐项与 JavaScript 结果比较，通过才写出 HTML 和[核单结果](成品/核单结果.json)。这一步用于构建可审查的样例，手工输入的新订单在浏览器中即时计算。
4. [执行回执](成品/运行回执.json)保留官方执行器生成的输入、脚本和产物摘要，已去除本机绝对路径。未改动的下载文件可使用 SHA-256 检查。每次重新推理会产生新的耗时和回执。

## 实际跑出了什么

同一轮推理，按每条是否命中预设代码计分。空输出算错。加入规则的列直接复用原结果，额外使用身份和底单，未二次调用模型。ASK 只有在预期本来就是需要追问时才算对。人工确认不参与评分。

| 比较项 | 六条主例 | 十二条独立测试 | 合计 |
|---|---:|---:|---:|
| 模型原答 | 4/6 | 8/12 | 12/18 |
| 加入核对规则 | 5/6 | 11/12 | 16/18 |

18 次请求累计 8.542 秒，另计文件校验与启动 6.017 秒。第 3 条到达输出上限，未返回有效内容。第 13 条应换豆腐饭，模型却选了原来的鸡腿饭。规则只能要求人工复核。两条均计错。这个小样本用于演示失误和处理方式，不能推出店铺真实误单率或节省的工时。

![同一批样例的逐行回答、核对后建议和目标](演示/02-inference.png)

## 本机运行

在 Windows x64 下使用 Node 24.15.0、Git、PowerShell 7、uv 与 Python 3.12。实测 RTX 4060 Laptop GPU，Vulkan1，99 个请求卸载层，6 线程，4096 上下文，每条最多 48 个生成 token，温度 0，种子 133，关闭思考。模型输出和耗时可能随驱动和设备而变。

- [SparkACEHarness](https://github.com/XHToken/spark-ace-harness/tree/c0a82c0daec68be692b8feb52cf0c1d5a4240a30)，版本 `c0a82c0daec68be692b8feb52cf0c1d5a4240a30`，官方 Windows runtime-v1，推理引擎 `f0a99aabf082d42a7eb5cb3a605e8909a60cb547`。
- [XHToken/Spark-X2.6-1.7B-GGUF](https://huggingface.co/XHToken/Spark-X2.6-1.7B-GGUF/tree/547ea7e236a6021ff027eab8e393f1bc38b6de81)，官方 Q4_K_M，revision `547ea7e236a6021ff027eab8e393f1bc38b6de81`，从 Hugging Face 下载。文件 1,768,720,512 字节，SHA-256 为 `7abd9859c10924be3c583945456fa9b25d0569484876105a7b7376f7938fffb7`。
- 依赖来自各自上游。Harness 与模型的 Apache-2.0 许可见上游仓库。此项目不分发它们的代码、权重或可执行文件。

无需模型的测试可直接运行 `node --test duidai/check.test.cjs`。八组测试含 256 种组合。复跑建议使用独立副本，重新测量与打包会更新本地的实测和成品文件。

```powershell
git clone https://github.com/Huiluck/duidai.git
Set-Location duidai
# 同意下载上述约 1.77 GB 权重后再使用 -DownloadModel
./setup.ps1 -DownloadModel
node duidai/measure.mjs
node duidai/pack.mjs
node --test duidai/check.test.cjs
node duidai/serve.mjs
```

看到就绪提示后访问 http://127.0.0.1:17483/ ，点「导入新单」，在底部选择「用本机 Spark 识别」。Ctrl+C 关闭。前述脚本只使用 Harness 的本地运行时和结构化执行器，无需启动完整工作台。设备探测不到 NVIDIA Vulkan 时使用 CPU。

选做浏览器检查需要本机 Chrome。用 `npm install --prefix .runtime/tools --ignore-scripts --no-audit --no-fund playwright-core@1.66.1` 安装测试工具。在关闭前一服务后执行 `node duidai/serve.mjs --test`，它会复跑浏览器用例并更新截图。截图中的输入和实测列表为便于阅读展开了滚动区域。打印画面采用浏览器打印样式预览，未连接实体打印机。

## 分工与数据

个人参赛。[Huiluck](https://github.com/Huiluck) 决定制作样品并参赛，提供本机和发布授权。OpenAI Codex 负责选题设计、合成订单、实现、运行、测试和图文撰写。Spark-X2.6 负责本机留言分类。姓名、回访和店员操作均为模拟，没有使用真实订单或顾客资料。
