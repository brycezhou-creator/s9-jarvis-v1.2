#!/bin/bash

# 文件快照生成脚本
# 用途：记录当前项目文件状态，方便后续对比变更

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SNAPSHOT_DIR="$PROJECT_ROOT/snapshots"
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
SNAPSHOT_FILE="$SNAPSHOT_DIR/snapshot-$TIMESTAMP.txt"

# 创建快照目录
mkdir -p "$SNAPSHOT_DIR"

echo "📸 正在生成项目快照..."
echo "时间戳: $TIMESTAMP"
echo ""

# 生成快照文件
{
    echo "================================================"
    echo "项目快照 - Project Snapshot"
    echo "生成时间: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "================================================"
    echo ""
    
    echo "## 核心源码文件 (src/)"
    echo "---"
    find "$PROJECT_ROOT/src" -type f \( -name "*.tsx" -o -name "*.ts" -o -name "*.jsx" -o -name "*.js" \) -not -path "*/node_modules/*" -not -path "*/.next/*" | sort | while read file; do
        rel_path="${file#$PROJECT_ROOT/}"
        file_size=$(wc -c < "$file" | tr -d ' ')
        line_count=$(wc -l < "$file" | tr -d ' ')
        last_modified=$(stat -f "%Sm" -t "%Y-%m-%d %H:%M:%S" "$file" 2>/dev/null || stat -c "%y" "$file" 2>/dev/null | cut -d'.' -f1)
        echo "[$rel_path] - $line_count 行, $file_size 字节, 修改于: $last_modified"
    done
    
    echo ""
    echo "## 组件文件 (components/)"
    echo "---"
    find "$PROJECT_ROOT/components" -type f \( -name "*.tsx" -o -name "*.ts" \) 2>/dev/null | sort | while read file; do
        rel_path="${file#$PROJECT_ROOT/}"
        file_size=$(wc -c < "$file" | tr -d ' ')
        line_count=$(wc -l < "$file" | tr -d ' ')
        last_modified=$(stat -f "%Sm" -t "%Y-%m-%d %H:%M:%S" "$file" 2>/dev/null || stat -c "%y" "$file" 2>/dev/null | cut -d'.' -f1)
        echo "[$rel_path] - $line_count 行, $file_size 字节, 修改于: $last_modified"
    done
    
    echo ""
    echo "## 配置文件"
    echo "---"
    for config_file in "package.json" "tsconfig.json" "vite.config.ts" "tailwind.config.js" "store.ts"; do
        if [ -f "$PROJECT_ROOT/$config_file" ]; then
            file_size=$(wc -c < "$PROJECT_ROOT/$config_file" | tr -d ' ')
            line_count=$(wc -l < "$PROJECT_ROOT/$config_file" | tr -d ' ')
            last_modified=$(stat -f "%Sm" -t "%Y-%m-%d %H:%M:%S" "$PROJECT_ROOT/$config_file" 2>/dev/null || stat -c "%y" "$PROJECT_ROOT/$config_file" 2>/dev/null | cut -d'.' -f1)
            echo "[$config_file] - $line_count 行, $file_size 字节, 修改于: $last_modified"
        fi
    done
    
    echo ""
    echo "## 文档文件 (docs/)"
    echo "---"
    find "$PROJECT_ROOT/docs" -type f -name "*.md" 2>/dev/null | sort | while read file; do
        rel_path="${file#$PROJECT_ROOT/}"
        file_size=$(wc -c < "$file" | tr -d ' ')
        line_count=$(wc -l < "$file" | tr -d ' ')
        last_modified=$(stat -f "%Sm" -t "%Y-%m-%d %H:%M:%S" "$file" 2>/dev/null || stat -c "%y" "$file" 2>/dev/null | cut -d'.' -f1)
        echo "[$rel_path] - $line_count 行, $file_size 字节, 修改于: $last_modified"
    done
    
    echo ""
    echo "================================================"
    echo "快照生成完成"
    echo "================================================"
} > "$SNAPSHOT_FILE"

echo "✅ 快照已保存到: $SNAPSHOT_FILE"
echo ""
echo "💡 提示：下次交付前运行此脚本，然后使用以下命令对比变更："
echo "   diff snapshots/snapshot-<上次时间戳>.txt snapshots/snapshot-$TIMESTAMP.txt"
echo ""

# 创建一个 latest.txt 的软链接，方便快速访问最新快照
ln -sf "snapshot-$TIMESTAMP.txt" "$SNAPSHOT_DIR/latest.txt"
echo "📌 最新快照链接: snapshots/latest.txt"

