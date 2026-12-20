# 页间 · 校园旧书循环计划

> 一个用“以书换书”连接校园读者的 Web 前端应用。  
> Web 前端技术期末大作业 · 20250305 林彩霞 · 数据1班

![首页预览](docs/screenshots/01_首页.png)

## 一、项目简介

页间（Yéjiān / Campus Book Loop）是一个校园旧书循环平台。它没有支付、没有商品价格，也不依赖后端服务器：用户把读完的书放上书架，用自己发布的一本书去申请交换另一本；线下见面完成交换后，再回到“我的书房”标记完成。

项目从真实的校园场景出发，把“找书—申请—交换—记录”做成一条可以走通的路径，而不是一组孤立页面。整个站点使用原生 HTML、CSS3 和 JavaScript ES Modules 构成，Bootstrap 5.3 提供容器、表单与基础样式支持。

## 二、功能与页面

| 页面 | 文件 | 核心功能 |
| --- | --- | --- |
| 首页 | `index.html` | 品牌首屏、搜索入口、数据统计、本季荐读、六个分类书架、换书流程与交换点 |
| 书库 | `books.html` | 关键词搜索、分类 / 书况 / 只看可换筛选、排序、分页、筛选条件同步到 URL、Loading 与空状态 |
| 图书详情 | `book.html?id=b001` | 根据 `id` 动态展示书目、书主纸条、书况、发起换书申请、相似书目 |
| 发布一本书 | `publish.html` | 受控表单、逐项校验、实时 SVG 封面预览、写入本地书架、发布成功弹窗 |
| 我的书房 | `profile.html` | 收藏、我的发布、换书申请三个标签页；申请支持标记完成与取消 |
| 关于页间 | `about.html` | 项目理念、交换公约、FAQ、项目信息 |

### 业务闭环

1. 在首页或书库找到一本书，打开详情页。
2. 如果还没有发布过书，详情页会引导先去发布；发布后新书会立刻出现在书库中。
3. 在详情页选择自己的一本书，提交换书申请。
4. 到“我的书房 → 换书申请”查看申请，线下交换后点击“标记完成”。
5. 完成后，目标书和用来交换的书都会自动标记为“已换出”，不能再被申请。
6. 收藏、发布、申请及完成状态均保存在浏览器 `localStorage`，刷新后保持。

## 三、技术栈

- **HTML5**：语义化页面结构、表单、原生 `<dialog>`、`<details>`。
- **CSS3**：自定义属性、Grid、Flexbox、过渡动画、响应式媒体查询。
- **JavaScript ES Modules**：按页面与组件拆分模块，使用 `fetch` 异步加载 JSON。
- **Bootstrap 5.3**：容器、视觉隐藏、表单控件基础样式（本地文件，无 CDN 依赖）。
- **localStorage**：收藏、用户发布、换书申请的本地持久化。
- **SVG**：18 张原创书籍封面、品牌图形与空状态插画。

## 四、目录结构

```text
20250305林彩霞_web期末大作业/
├─ index.html                     首页
├─ books.html                     书库检索页
├─ book.html                      图书详情页（?id= 动态参数）
├─ publish.html                   发布表单页
├─ profile.html                   我的书房
├─ about.html                     关于页
├─ README.md
├─ assets/
│  ├─ covers/                     18 张原创 SVG 书籍封面
│  └─ images/                     品牌标记、印章、植物、头像、空状态插画
├─ css/
│  └─ styles.css                  全站样式
├─ data/
│  ├─ books.json                  基础书目数据
│  └─ categories.json             分类书架数据
├─ docs/
│  ├─ Web前端技术期末报告_20250305林彩霞.docx   期末报告（Word）
│  ├─ Web前端技术期末报告_20250305林彩霞.pdf    期末报告（PDF）
│  ├─ 演示视频脚本.md             5-10 分钟录屏分段脚本
│  ├─ 答辩提纲.md                 答辩 / 视频讲解提纲
│  ├─ 测试记录.md                 功能与响应式测试记录
│  └─ screenshots/                报告与 README 使用的截图（含 Git 记录）
├─ js/
│  ├─ main.js                     入口：头尾注入、全站收藏事件、页面模块动态加载
│  ├─ store.js                    数据层：fetch、localStorage、申请与完成状态
│  ├─ utils.js                    转义、日期、查询参数、滚动显现、数字动画
│  ├─ components/                 7 个可复用组件（见下）
│  └─ pages/                      6 个页面模块
└─ vendor/bootstrap/              Bootstrap 5.3.9 CSS
```

## 五、如何运行

项目使用 ES Modules 与 `fetch`，**不能直接双击 HTML 文件**（浏览器的 `file://` 协议会阻止模块导入和 JSON 读取）。

### 推荐方式：VS Code Live Server

1. 用 VS Code 打开项目根目录。
2. 安装并启动 Live Server。
3. 打开 `http://127.0.0.1:5500/index.html`。

### 或者：Python 本地服务器

在项目根目录执行：

```bash
python -m http.server 8080
```

然后打开：

```text
http://127.0.0.1:8080/index.html
```

项目不需要 `npm install`，也没有构建步骤。

> 如果页面顶部出现“读取数据失败”，请先检查地址栏是不是 `http://` 开头，以及是否在项目根目录启动服务器。

## 六、组件与模块

| 组件 / 模块 | 位置 | 作用 |
| --- | --- | --- |
| `SiteChrome` | `js/components/SiteChrome.js` | 统一注入桌面导航、移动抽屉、页脚与底部导航 |
| `BookCard` | `js/components/BookCard.js` | 书籍卡片，支持收藏按钮、已换出遮罩与骨架屏 |
| `Pagination` | `js/components/Pagination.js` | 可复用分页器，负责页码、上一页/下一页与省略号 |
| `Modal` | `js/components/Modal.js` | 基于原生 `<dialog>` 的弹窗组件；`confirmAction()` 用于确认框 |
| `Toast` | `js/components/Toast.js` | 全局操作提示，带自动关闭与错误状态 |
| `EmptyState` | `js/components/EmptyState.js` | 复用空状态插画、标题、说明与行动按钮 |
| `Cover` | `js/components/Cover.js` | 把用户输入即时合成为 SVG 封面并转成 data URL |
| `store.js` | `js/store.js` | 异步加载、收藏、发布、申请、完成与取消；派发 `yejian:change` 事件 |

全站收藏按钮使用事件委托，点击后由 `main.js` 调用 `toggleFavorite()`，再同步所有同书按钮、页头计数与提示条。

## 七、数据设计

### `data/books.json`

每条基础书目包含以下字段：

```json
{
  "id": "b001",
  "title": "山茶文具店",
  "author": "小川糸",
  "category": "文学",
  "categorySlug": "literature",
  "condition": "九成新",
  "owner": "陈同学",
  "ownerNote": "2023级 · 新闻系",
  "location": "图书馆北门",
  "publisher": "湖南文艺出版社",
  "year": 2018,
  "pages": 304,
  "heat": 168,
  "tags": ["治愈", "书信", "日系"],
  "summary": "……",
  "note": "……",
  "cover": "assets/covers/b001.svg",
  "available": true,
  "featured": true,
  "dateAdded": "2026-12-12"
}
```

### `localStorage`

| Key | 内容 |
| --- | --- |
| `yejian:v1:favorites` | 收藏的书籍 id 数组 |
| `yejian:v1:published` | 用户发布的书；含标题、分类、封面 data URL 等 |
| `yejian:v1:requests` | 换书申请，含目标书、交换书、备注、状态与时间 |

`getAllBooks()` 在读取时会把用户发布的书与基础书目合并，并从“已完成”的申请推导出两本书的不可交换状态。因此“标记完成”不需要单独维护另一份库存表，状态不会出现两处不一致。

## 八、作业要求对照

| 要求 | 实现位置 |
| --- | --- |
| 至少 5 个核心页面 | 首页、书库、详情、发布、书房（另有关于页） |
| 数据抽离、动态渲染 | `data/books.json`、`data/categories.json`；`BookCard` 与各页面 JS 动态生成 |
| 详情页动态传参 | `book.html?id=...`；`detail.js` 通过 `getQueryParam('id')` 读取 |
| 响应式布局 | 1200px 桌面、768px 平板、390px / 375px 手机；CSS Grid + Flexbox |
| 至少 3 个可复用业务组件 | `BookCard`、`Modal`、`Pagination`、`EmptyState`、`Toast`、`SiteChrome` |
| 异步加载与 Loading / Empty | `store.js` 中 `fetch` + 220ms 过渡；书库 / 首页 / 详情 / 书房骨架屏；搜索无结果与收藏 / 发布 / 申请空状态 |
| Flex + Grid、5 种以上标签 | 页面与样式均使用；`header`、`nav`、`main`、`section`、`article`、`form`、`dialog`、`details`、`figure` 等 |
| 3 处以上动画 | 书本漂浮、印章旋转、滚动显现、卡片悬浮、骨架屏闪光、弹窗 / Toast 入场 |
| 跨页面闭环与本地持久化 | 收藏 → 发布 → 申请 → 完整交换，全部经 `localStorage` 保持 |
| README | 本文件 |

## 九、体验设计说明

- **视觉**：以“纸张 / 松墨 / 柿子橙”为主色，避免常规电商式的蓝白方案；标题使用宋体，正文使用系统无衬线字体。
- **封面**：基础书目使用 18 张原创 SVG 封面，用户发布则按标题、作者与主题实时合成封面，不需要上传图片。
- **移动端**：桌面导航收缩为右上角抽屉，页面底部有四个快捷入口；在 390px 宽度下无横向溢出。
- **可访问性**：所有主要内容有语义标签；图片有替代文本；图标按钮有 `aria-label`；收藏按钮维护 `aria-pressed`；弹窗使用原生 `<dialog>` 的焦点管理；提供键盘跳转到正文的 Skip Link。
- **降级**：`prefers-reduced-motion` 下停止漂浮、旋转与滚动显现动画。

## 十、已知限制与后续方向

当前版本是纯前端课程原型，限制包括：

1. **没有真实账号系统**：使用“林同学”作为本地用户，不做真实登录与权限隔离。
2. **换书只在本机保存**：不同浏览器之间不同步；线下交换依赖双方自行确认。
3. **没有聊天与图片上传**：书况依赖文字描述，用户封面为程序生成。
4. **没有后端数据库**：后续可以把 `data/books.json` 与申请数据迁移到 Express / Spring Boot 接口，把 `localStorage` 替换为数据库。
5. **没有支付与物流**：这是“以书换书”的产品设定，不是功能缺失。

后续计划：增加简单的登录 / 设备标识、图片上传、申请留言对话、可信书况审核、真正的后端存储与搜索分词。

## 十一、项目报告与开发过程

- 期末报告：`docs/Web前端技术期末报告_20250305林彩霞.docx`（同时提供同名 PDF）。
- 报告包含项目背景、技术选型、架构与页面关系图、逐页功能说明、核心代码、视觉与响应式设计、问题与解决方案、测试摘要和附录。
- 开发过程：项目以 Git 管理，至少有 6 次阶段性提交；报告附录 B 包含真实 `git log` 截图与提交摘要，截图也保存在 `docs/screenshots/18_Git提交记录.png`。

## 十二、演示与提交

- 演示视频建议按 `docs/演示视频脚本.md` 的 8 分钟节奏录制，覆盖本地启动、全部页面、完整换书闭环与核心代码。
- 提交时请把项目源码、说明文档、报告和演示视频一起打包为 `20250305林彩霞_web期末大作业.zip`。
- 发布测试后可以在“我的书房”页面底部点击“清空本地数据”，恢复干净初始状态。

## 十三、作者

**林彩霞** · 20250305 · 数据1班  
《Web 前端技术》期末大作业 · 2026 年 12 月
