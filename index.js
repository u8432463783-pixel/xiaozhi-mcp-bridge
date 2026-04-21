const WebSocket = require('ws');
const fs = require('fs');
const path = require('path');

// 从环境变量读取配置，或使用默认值
const XIAOZHI_WS = process.env.XIAOZHI_WS_URL;
const MCP_CONFIG_PATH = path.join(__dirname, 'mcp-config.json');

if (!XIAOZHI_WS) {
  console.error('❌ 错误: 请设置环境变量 XIAOZHI_WS_URL');
  console.error('示例: XIAOZHI_WS_URL=wss://api.xiaozhi.me/mcp/?token=xxx');
  process.exit(1);
}

// 加载MCP配置
let MCP_CONFIG;
try {
  MCP_CONFIG = JSON.parse(fs.readFileSync(MCP_CONFIG_PATH, 'utf8'));
  console.log('📋 已加载 MCP 配置文件');
} catch (e) {
  console.error('❌ 加载 mcp-config.json 失败:', e.message);
  process.exit(1);
}

console.log('🚀 小智 MCP 桥接服务启动中...');
console.log('📡 正在连接小智接入点...');

// 存储所有可用的工具
const availableTools = [];

// 解析配置中的所有工具
for (const [serverName, serverConfig] of Object.entries(MCP_CONFIG.mcpServers)) {
  if (serverConfig.tools) {
    for (const tool of serverConfig.tools) {
      availableTools.push({
        server: serverName,
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters || {}
      });
    }
  }
}

console.log(`🔧 已注册 ${availableTools.length} 个工具:`);
availableTools.forEach(t => console.log(`   - ${t.name}: ${t.description}`));

// 连接小智
let xiaozhiWs = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10;

function connect() {
  xiaozhiWs = new WebSocket(XIAOZHI_WS);
  
  xiaozhiWs.on('open', () => {
    console.log('✅ 已连接到小智接入点');
    reconnectAttempts = 0;
    
    // 注册所有工具
    console.log('📤 向小智注册 MCP 服务...');
    const registerMsg = {
      type: 'register_tools',
      tools: availableTools.map(t => ({
        name: t.name,
        description: t.description,
        parameters: t.parameters
      }))
    };
    xiaozhiWs.send(JSON.stringify(registerMsg));
    console.log('✅ MCP 服务注册完成，等待调用...');
  });

  xiaozhiWs.on('message', (data) => {
    try {
      const msg = JSON.parse(data.toString());
      console.log(`📨 收到消息类型: ${msg.type}`);
      
      if (msg.type === 'call_tool' || msg.type === 'tool_call') {
        handleToolCall(msg);
      } else if (msg.type === 'ping' || msg.type === 'heartbeat') {
        // 响应心跳
        xiaozhiWs.send(JSON.stringify({ type: 'pong' }));
      }
    } catch (e) {
      console.error('❌ 解析消息失败:', e.message);
    }
  });

  xiaozhiWs.on('error', (err) => {
    console.error('❌ WebSocket 错误:', err.message);
  });

  xiaozhiWs.on('close', () => {
    console.log('⚠️ 连接已关闭');
    reconnectAttempts++;
    
    if (reconnectAttempts < MAX_RECONNECT_ATTEMPTS) {
      const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
      console.log(`🔄 ${delay/1000}秒后进行第 ${reconnectAttempts} 次重连...`);
      setTimeout(connect, delay);
    } else {
      console.error('❌ 重连次数已达上限，请检查配置后重启服务');
    }
  });
}

// 处理工具调用
async function handleToolCall(msg) {
  const toolName = msg.tool_name || msg.name || msg.tool;
  const toolArgs = msg.tool_args || msg.arguments || msg.args || {};
  const callId = msg.call_id || msg.id || Date.now().toString();
  
  console.log(`\n🔧 调用工具: ${toolName}`);
  console.log(`📝 参数:`, JSON.stringify(toolArgs));
  
  let result = null;
  
  try {
    // 时间服务
    if (toolName === 'get_current_time') {
      const now = new Date();
      result = {
        success: true,
        time: now.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }),
        date: now.toLocaleDateString('zh-CN'),
        weekday: ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][now.getDay()],
        timestamp: now.getTime(),
        timezone: 'Asia/Shanghai (UTC+8)'
      };
    }
    
    // 天气服务（模拟数据）
    else if (toolName === 'get_weather') {
      const city = toolArgs.city || '北京';
      const weathers = ['晴', '多云', '阴', '小雨', '大雨'];
      const temps = [20, 22, 25, 28, 30];
      const randomIndex = Math.floor(Math.random() * weathers.length);
      
      result = {
        success: true,
        city: city,
        weather: weathers[randomIndex],
        temperature: `${temps[randomIndex]}°C`,
        humidity: `${50 + Math.floor(Math.random() * 30)}%`,
        wind: '东南风 2-3级',
        aqi: 50 + Math.floor(Math.random() * 100),
        tips: randomIndex < 2 ? '天气不错，适合外出' : '建议带伞',
        update_time: new Date().toLocaleString('zh-CN')
      };
    }
    
    // 礼物推荐服务
    else if (toolName === 'recommend_gift') {
      const occasion = toolArgs.occasion || '生日';
      const budget = toolArgs.budget || '100-500';
      const recipient = toolArgs.recipient || '朋友';
      
      const giftDatabase = {
        '生日': [
          { name: '精美香薰蜡烛礼盒', price: '¥168', reason: '营造温馨氛围，适合生日派对' },
          { name: '定制照片书', price: '¥198', reason: '记录美好回忆，个性化礼物' },
          { name: '蓝牙音箱', price: '¥299', reason: '实用且有趣，天天都能用' },
          { name: '高档巧克力礼盒', price: '¥128', reason: '甜蜜祝福，经典礼物' }
        ],
        '节日': [
          { name: '红包礼盒', price: '¥88', reason: '传统节日必备' },
          { name: '茶叶礼盒', price: '¥258', reason: '健康养生，老少皆宜' },
          { name: '鲜花束', price: '¥199', reason: '表达祝福与心意' }
        ],
        '纪念日': [
          { name: '情侣对戒', price: '¥599', reason: '爱情的见证' },
          { name: '定制情侣杯', price: '¥158', reason: '每天都能想起对方' },
          { name: '浪漫晚餐体验券', price: '¥388', reason: '创造美好回忆' }
        ],
        '默认': [
          { name: '精美笔记本', price: '¥68', reason: '实用且贴心' },
          { name: '绿植盆栽', price: '¥88', reason: '净化空气，增添生机' },
          { name: '零食大礼包', price: '¥128', reason: '满足味蕾，快乐加倍' }
        ]
      };
      
      const gifts = giftDatabase[occasion] || giftDatabase['默认'];
      
      result = {
        success: true,
        occasion: occasion,
        recipient: recipient,
        budget: budget,
        recommendations: gifts.slice(0, 3),
        tips: '建议根据对方兴趣爱好选择，附上手写卡片更有心意'
      };
    }
    
    // 笑话服务
    else if (toolName === 'get_joke') {
      const jokes = [
        '为什么程序员喜欢黑暗模式？因为光会吸引bug！',
        '有一个程序员去面试，面试官问：你有什么特长？程序员说：我会修电脑。面试官说：我们是招程序员的。程序员说：对啊，我就是程序员啊！',
        '为什么程序员分不清万圣节和圣诞节？因为 Oct 31 = Dec 25'
      ];
      result = {
        success: true,
        joke: jokes[Math.floor(Math.random() * jokes.length)]
      };
    }
    
    // 未知工具
    else {
      result = {
        success: false,
        error: `未知工具: ${toolName}`,
        available_tools: availableTools.map(t => t.name)
      };
    }
    
  } catch (e) {
    result = {
      success: false,
      error: e.message
    };
  }
  
  // 发送结果
  const response = {
    type: 'tool_result',
    call_id: callId,
    tool_name: toolName,
    result: result
  };
  
  xiaozhiWs.send(JSON.stringify(response));
  console.log(`✅ 已返回结果`);
}

// 启动连接
connect();

// 保持进程运行
process.on('SIGTERM', () => {
  console.log('📛 收到终止信号，正在关闭...');
  if (xiaozhiWs) xiaozhiWs.close();
  process.exit(0);
});

console.log('\n🌐 服务已就绪，等待小智调用...');
console.log('💡 提示: 对小智说 "现在几点了"、"北京天气怎么样"、"推荐一个生日礼物" 试试');
