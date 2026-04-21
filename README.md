# 小智 MCP 桥接服务

一个用于连接小智设备与自定义MCP服务的桥接程序，支持部署到Railway等云平台。

## 功能

- ⏰ **时间服务**：获取当前时间、日期、星期
- 🌤️ **天气服务**：查询城市天气信息
- 🎁 **礼物推荐**：根据场合推荐合适的礼物
- 😄 **笑话服务**：讲一个笑话让你开心

## 本地运行

```bash
# 安装依赖
npm install

# 设置环境变量
export XIAOZHI_WS_URL="wss://api.xiaozhi.me/mcp/?token=你的token"

# 运行
npm start
```

## Railway 部署步骤

### 1. 上传到 GitHub

将本项目所有文件上传到你的 GitHub 仓库。

### 2. 创建 Railway 项目

1. 访问 https://railway.app
2. 用 GitHub 账号登录
3. 点击 "New Project"
4. 选择 "Deploy from GitHub repo"
5. 选择你创建的仓库

### 3. 配置环境变量

在 Railway 项目设置中添加：

| 变量名 | 值 |
|--------|---|
| `XIAOZHI_WS_URL` | `wss://api.xiaozhi.me/mcp/?token=你的完整token` |

### 4. 部署

点击 "Deploy" 按钮，等待部署完成。

### 5. 查看日志

在 Deployments 页面查看日志，确认显示：
```
✅ 已连接到小智接入点
✅ MCP 服务注册完成，等待调用...
```

## 测试

对小智说：
- "现在几点了？"
- "北京天气怎么样？"
- "帮我推荐一个生日礼物"
- "讲个笑话"

## 文件说明

| 文件 | 说明 |
|------|------|
| `package.json` | 项目配置和依赖 |
| `index.js` | 主程序代码 |
| `mcp-config.json` | MCP 服务配置 |
| `Procfile` | Railway 启动命令 |

## 自定义服务

在 `mcp-config.json` 中添加新的服务配置，然后在 `index.js` 的 `handleToolCall` 函数中添加对应的处理逻辑。

## 注意事项

1. 确保 `XIAOZHI_WS_URL` 环境变量设置正确
2. 小智 token 有效期较长，但如有问题需要重新获取
3. Railway 免费额度有限，注意监控使用情况

## License

MIT
