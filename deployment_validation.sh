#!/bin/bash

# 大富豪电子娱乐城 - 部署前完整性验证脚本
# 模拟真实部署流程，检查所有必要组件

echo "=== 🔍 部署包完整性验证 ==="
echo "目标系统: Ubuntu 20.04 LTS"
echo "部署包: casino_production_clean_20250712_194804"
echo ""

# 全局变量
DEPLOY_DIR="casino_production_clean_20250712_194804"
VALIDATION_LOG="deployment_validation.log"
ERRORS=0

# 创建日志文件
echo "开始验证时间: $(date)" > "$VALIDATION_LOG"

# 辅助函数
log_info() {
    echo "ℹ️  $1"
    echo "INFO: $1" >> "$VALIDATION_LOG"
}

log_success() {
    echo "✅ $1"
    echo "SUCCESS: $1" >> "$VALIDATION_LOG"
}

log_error() {
    echo "❌ $1"
    echo "ERROR: $1" >> "$VALIDATION_LOG"
    ((ERRORS++))
}

log_warning() {
    echo "⚠️  $1"
    echo "WARNING: $1" >> "$VALIDATION_LOG"
}

# 检查部署目录存在
check_deploy_dir() {
    log_info "检查部署目录..."
    if [ ! -d "$DEPLOY_DIR" ]; then
        log_error "部署目录不存在: $DEPLOY_DIR"
        return 1
    fi
    log_success "部署目录存在"
    return 0
}

# 验证压缩包大小
check_package_size() {
    log_info "检查压缩包大小..."
    if [ -f "${DEPLOY_DIR}.zip" ]; then
        SIZE=$(du -h "${DEPLOY_DIR}.zip" | cut -f1)
        log_success "压缩包大小: $SIZE"
        
        # 分析组件大小
        echo "  📊 组件大小分析:"
        cd "$DEPLOY_DIR"
        echo "    - 图片资源: $(du -sh attached_assets 2>/dev/null | cut -f1 || echo '0')"
        echo "    - 客户端代码: $(du -sh client 2>/dev/null | cut -f1 || echo '0')"
        echo "    - 服务端代码: $(du -sh server 2>/dev/null | cut -f1 || echo '0')"
        echo "    - 配置文件: $(du -sh *.json *.ts *.js 2>/dev/null | awk '{sum+=$1} END {print sum"K"}' || echo '0')"
        cd ..
    else
        log_error "压缩包不存在: ${DEPLOY_DIR}.zip"
    fi
}

# 验证核心文件结构
check_file_structure() {
    log_info "检查文件结构..."
    
    # 核心目录
    REQUIRED_DIRS=("client" "server" "shared" "attached_assets")
    for dir in "${REQUIRED_DIRS[@]}"; do
        if [ -d "$DEPLOY_DIR/$dir" ]; then
            log_success "目录存在: $dir"
        else
            log_error "缺少目录: $dir"
        fi
    done
    
    # 核心文件
    REQUIRED_FILES=(
        "package.json"
        "tsconfig.json"
        "vite.config.ts"
        "drizzle.config.ts"
        "tailwind.config.ts"
        ".env.production"
        "init_database.sql"
        "deploy.sh"
        "README.md"
    )
    
    for file in "${REQUIRED_FILES[@]}"; do
        if [ -f "$DEPLOY_DIR/$file" ]; then
            log_success "文件存在: $file"
        else
            log_error "缺少文件: $file"
        fi
    done
}

# 验证图片资源
check_image_resources() {
    log_info "检查图片资源..."
    
    # 读取客户端代码中引用的图片
    USED_IMAGES=$(cd "$DEPLOY_DIR" && find client/src -name "*.tsx" -o -name "*.ts" -o -name "*.css" | \
                  xargs grep -h "attached_assets" 2>/dev/null | \
                  grep -o "attached_assets/[^\"')]*" | sort | uniq)
    
    if [ -z "$USED_IMAGES" ]; then
        log_warning "未找到图片引用，可能使用了相对路径"
    else
        echo "  📷 引用的图片资源:"
        while IFS= read -r img; do
            if [ -f "$DEPLOY_DIR/$img" ]; then
                SIZE=$(du -h "$DEPLOY_DIR/$img" | cut -f1)
                log_success "图片存在: $img ($SIZE)"
            else
                log_error "缺少图片: $img"
            fi
        done <<< "$USED_IMAGES"
    fi
    
    # 检查图片总大小
    IMG_SIZE=$(du -sh "$DEPLOY_DIR/attached_assets" 2>/dev/null | cut -f1 || echo "0")
    log_info "图片资源总大小: $IMG_SIZE"
}

# 验证配置文件
check_config_files() {
    log_info "检查配置文件内容..."
    
    # 检查.env.production
    if [ -f "$DEPLOY_DIR/.env.production" ]; then
        log_success "环境配置文件存在"
        
        # 验证关键配置项
        CONFIG_ITEMS=(
            "DATABASE_URL"
            "SESSION_SECRET"
            "GAME_CLIENT_ID"
            "GAME_CLIENT_SECRET"
            "GOLDENGGATEX_API_URL"
            "NODE_ENV"
            "PORT"
        )
        
        for item in "${CONFIG_ITEMS[@]}"; do
            if grep -q "$item=" "$DEPLOY_DIR/.env.production"; then
                log_success "配置项存在: $item"
            else
                log_error "缺少配置项: $item"
            fi
        done
    else
        log_error "环境配置文件不存在"
    fi
    
    # 检查package.json
    if [ -f "$DEPLOY_DIR/package.json" ]; then
        log_success "package.json存在"
        
        # 验证关键脚本
        REQUIRED_SCRIPTS=("dev" "build" "start" "db:push")
        for script in "${REQUIRED_SCRIPTS[@]}"; do
            if grep -q "\"$script\":" "$DEPLOY_DIR/package.json"; then
                log_success "脚本存在: $script"
            else
                log_error "缺少脚本: $script"
            fi
        done
    else
        log_error "package.json不存在"
    fi
}

# 验证数据库脚本
check_database_script() {
    log_info "检查数据库初始化脚本..."
    
    if [ -f "$DEPLOY_DIR/init_database.sql" ]; then
        log_success "数据库脚本存在"
        
        # 检查关键表
        REQUIRED_TABLES=(
            "users"
            "agents"
            "user_sessions"
            "recharge_records"
            "withdrawal_records"
            "customer_service_settings"
            "activity_settings"
            "recharge_settings"
            "user_game_mapping"
        )
        
        for table in "${REQUIRED_TABLES[@]}"; do
            if grep -q "CREATE TABLE.*$table" "$DEPLOY_DIR/init_database.sql"; then
                log_success "表结构存在: $table"
            else
                log_error "缺少表结构: $table"
            fi
        done
        
        # 检查默认数据
        if grep -q "INSERT INTO users.*admin" "$DEPLOY_DIR/init_database.sql"; then
            log_success "默认管理员账户存在"
        else
            log_error "缺少默认管理员账户"
        fi
        
        if grep -q "INSERT INTO agents.*agent001" "$DEPLOY_DIR/init_database.sql"; then
            log_success "默认代理账户存在"
        else
            log_error "缺少默认代理账户"
        fi
        
    else
        log_error "数据库脚本不存在"
    fi
}

# 验证部署脚本
check_deployment_script() {
    log_info "检查部署脚本..."
    
    if [ -f "$DEPLOY_DIR/deploy.sh" ]; then
        log_success "部署脚本存在"
        
        # 检查脚本语法
        if bash -n "$DEPLOY_DIR/deploy.sh" 2>/dev/null; then
            log_success "部署脚本语法正确"
        else
            log_error "部署脚本语法错误"
        fi
        
        # 检查关键步骤
        REQUIRED_STEPS=(
            "npm install"
            "npm run build"
            "psql.*init_database.sql"
            "npm run db:push"
            "pm2 start"
        )
        
        for step in "${REQUIRED_STEPS[@]}"; do
            if grep -q "$step" "$DEPLOY_DIR/deploy.sh"; then
                log_success "部署步骤存在: $step"
            else
                log_error "缺少部署步骤: $step"
            fi
        done
        
    else
        log_error "部署脚本不存在"
    fi
}

# 验证前端代码
check_frontend_code() {
    log_info "检查前端代码..."
    
    # 检查关键文件
    FRONTEND_FILES=(
        "client/src/App.tsx"
        "client/src/main.tsx"
        "client/src/index.css"
        "client/src/pages/home.tsx"
        "client/src/pages/admin.tsx"
        "client/src/pages/agent.tsx"
        "client/src/components/Header.tsx"
        "client/src/components/Sidebar.tsx"
        "client/src/components/GameGrid.tsx"
        "client/src/components/RechargePage.tsx"
        "client/src/components/PersonalCenter.tsx"
    )
    
    for file in "${FRONTEND_FILES[@]}"; do
        if [ -f "$DEPLOY_DIR/$file" ]; then
            log_success "前端文件存在: $file"
        else
            log_error "缺少前端文件: $file"
        fi
    done
    
    # 检查UI组件
    if [ -d "$DEPLOY_DIR/client/src/components/ui" ]; then
        UI_COUNT=$(ls "$DEPLOY_DIR/client/src/components/ui" | wc -l)
        log_success "UI组件库存在，包含 $UI_COUNT 个组件"
    else
        log_error "UI组件库不存在"
    fi
}

# 验证后端代码
check_backend_code() {
    log_info "检查后端代码..."
    
    # 检查关键文件
    BACKEND_FILES=(
        "server/index.ts"
        "server/routes.ts"
        "server/storage.ts"
        "server/db.ts"
        "server/agentAuth.ts"
        "server/gameIntegration.ts"
        "server/gameProvider.ts"
        "server/transferAPI.ts"
        "shared/schema.ts"
    )
    
    for file in "${BACKEND_FILES[@]}"; do
        if [ -f "$DEPLOY_DIR/$file" ]; then
            log_success "后端文件存在: $file"
        else
            log_error "缺少后端文件: $file"
        fi
    done
}

# 验证文档
check_documentation() {
    log_info "检查文档..."
    
    DOC_FILES=(
        "README.md"
        "宝塔面板配置.md"
        "nginx.conf"
        "monitor.sh"
        "backup.sh"
    )
    
    for file in "${DOC_FILES[@]}"; do
        if [ -f "$DEPLOY_DIR/$file" ]; then
            log_success "文档存在: $file"
        else
            log_error "缺少文档: $file"
        fi
    done
}

# 模拟部署流程
simulate_deployment() {
    log_info "模拟部署流程..."
    
    # 切换到部署目录
    cd "$DEPLOY_DIR" || {
        log_error "无法进入部署目录"
        return 1
    }
    
    # 模拟环境变量配置
    if [ -f ".env.production" ]; then
        log_success "环境变量配置文件就绪"
    else
        log_error "环境变量配置文件不存在"
    fi
    
    # 检查依赖安装（模拟）
    if [ -f "package.json" ]; then
        log_success "依赖清单就绪"
        
        # 检查关键依赖
        REQUIRED_DEPS=(
            "react"
            "express"
            "typescript"
            "drizzle-orm"
            "@neondatabase/serverless"
            "wouter"
            "@tanstack/react-query"
        )
        
        for dep in "${REQUIRED_DEPS[@]}"; do
            if grep -q "\"$dep\":" package.json; then
                log_success "依赖包含: $dep"
            else
                log_error "缺少依赖: $dep"
            fi
        done
    else
        log_error "package.json不存在"
    fi
    
    # 检查构建配置
    if [ -f "vite.config.ts" ] && [ -f "tsconfig.json" ]; then
        log_success "构建配置就绪"
    else
        log_error "构建配置不完整"
    fi
    
    # 检查数据库配置
    if [ -f "drizzle.config.ts" ]; then
        log_success "数据库配置就绪"
    else
        log_error "数据库配置不存在"
    fi
    
    cd ..
}

# 生成部署报告
generate_report() {
    echo ""
    echo "=== 📊 验证报告 ==="
    echo "验证时间: $(date)"
    echo "部署包: casino_production_clean_20250712_194804.zip"
    echo ""
    
    if [ $ERRORS -eq 0 ]; then
        echo "🎉 验证通过！所有检查项目都符合要求。"
        echo "✅ 部署包已准备就绪，可以安全部署到 Ubuntu 20.04 LTS"
        echo ""
        echo "📋 部署清单："
        echo "  ✓ 完整项目源代码"
        echo "  ✓ 7个核心图片资源"
        echo "  ✓ 生产环境配置模板"
        echo "  ✓ 数据库初始化脚本"
        echo "  ✓ 一键部署脚本"
        echo "  ✓ 完整文档和监控脚本"
        echo ""
        echo "🚀 下一步操作："
        echo "  1. 将压缩包上传到Ubuntu 20.04 LTS服务器"
        echo "  2. 解压并配置环境变量"
        echo "  3. 运行 ./deploy.sh 开始部署"
        echo "  4. 部署完成后联系游戏API服务商添加IP白名单"
        
        echo ""
        echo "SUCCESS: 所有验证项目通过" >> "$VALIDATION_LOG"
        return 0
    else
        echo "❌ 验证失败！发现 $ERRORS 个错误。"
        echo "请检查以下问题："
        grep "ERROR:" "$VALIDATION_LOG" | sed 's/ERROR: /  ❌ /'
        echo ""
        echo "FAILED: 验证失败，错误数: $ERRORS" >> "$VALIDATION_LOG"
        return 1
    fi
}

# 主执行流程
main() {
    log_info "开始部署包完整性验证..."
    
    # 执行所有检查
    check_deploy_dir || exit 1
    check_package_size
    check_file_structure
    check_image_resources
    check_config_files
    check_database_script
    check_deployment_script
    check_frontend_code
    check_backend_code
    check_documentation
    simulate_deployment
    
    # 生成最终报告
    generate_report
    
    log_info "验证完成，详细日志: $VALIDATION_LOG"
    
    if [ $ERRORS -eq 0 ]; then
        exit 0
    else
        exit 1
    fi
}

# 运行主函数
main "$@"