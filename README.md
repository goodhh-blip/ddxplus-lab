# DDXPlus 知识表达与疾病诊断实验

本实验基于课程提供的 DDXPlus 教学子集，从零实现两种疾病诊断模型：

- **贝叶斯网络**：疾病类别节点指向 16 个二元证据节点，使用 CPT 与变量消元计算后验。
- **ID3 决策树**：使用信息熵/信息增益选择分裂特征，支持最大深度、最小叶样本数和预剪枝。

> 数据集仅用于教学，不构成医疗建议或临床决策依据。

## 项目结构

~~~text
ddxplus-lab/
  data/
    ddxplus.js          # 课程教学子集：4000 train / 1000 test
  python-lab/
    data.py             # 读取 ddxplus.js，解码位掩码
    bayes.py            # CPT 估计、变量消元、后验推理
    tree.py             # ID3、预测、规则提取、树规模统计
    run.py              # 命令行入口，生成 JSON/HTML 报告
  tests/
    test_models.py      # 核心正确性测试
  web/                  # 自建交互诊断页
    index.html
    app.js
    model.js
    style.css
  screenshots/          # 运行截图
  report/
    实验报告.md
    实验报告.pdf
  README.md
~~~

## 环境

- Python 3.9+
- 只使用 Python 标准库，无第三方依赖。

## 运行

在项目根目录执行：

~~~bash
py -3 python-lab/run.py --case 156 --html report.html
py -3 python-lab/run.py --case 156 --hide E_123 --html missing.html
py -3 python-lab/run.py --case 156 --evaluate --html evaluation.html
~~~

生成：

- report.html：同一病例的贝叶斯后验 + 决策树路径
- missing.html：隐藏 E_123 后的变量消元与决策树回退
- evaluation.html：1000 例测试集准确率与混淆矩阵

## 交互诊断页

双击或在浏览器打开：

~~~text
web/index.html
~~~

页面支持：

- 选择 30 条测试病例；
- 点击症状在“不知道 → 是 → 否”之间切换；
- 实时查看贝叶斯后验、决策树路径和回退结果；
- 显示真实标签；
- 导出当前推理 JSON。

如果修改了 Python 模型，可重新导出浏览器数据：

~~~bash
py -3 python-lab/export_web_model.py
~~~

## 测试

~~~bash
py -3 tests/test_models.py
~~~

## 参考结果

| 模型 | 测试准确率 | 说明 |
|---|---:|---|
| 贝叶斯网络 | 97.8% | 星形结构，16 个二元证据 |
| 预剪枝决策树 | 85.8% | 17 节点 / 9 叶 / 深度 4 |
| 未剪枝决策树 | 96.5% | 334 节点 / 180 叶 / 深度 18 |

## 数据集说明

- 课程子集包含 5 种疾病、16 个二元症状/风险因素，以及年龄和性别。
- 每条原始记录为 [年龄, 性别编码, 疾病索引, 证据位掩码]。
- 疾病索引从 0 开始：0 上呼吸道感染、1 支气管炎、2 肺炎、3 流感、4 过敏性鼻窦炎。
- 训练集 4000 条，测试集 1000 条；类别经过等量抽样，不代表真实发病率。
- 不要使用桌面上的 ddxplus-raw 文件夹；其中只有 macOS 的 ._ 元数据文件，实际数据缺失。

## GitHub

仓库链接：https://github.com/goodhh-blip/ddxplus-lab

## 说明

本项目用于课程实验与知识表达学习，不用于临床诊断。
