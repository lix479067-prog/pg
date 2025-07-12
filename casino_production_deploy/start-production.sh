#!/bin/bash
# 生产环境启动脚本

# 设置环境变量
export NODE_ENV=production

# 启动生产服务器
node dist/production.js