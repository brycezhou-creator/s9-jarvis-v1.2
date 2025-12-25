#!/bin/bash

# 快照对比脚本
# 用途：对比两次快照，生成变更报告

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SNAPSHOT_DIR="$PROJECT_ROOT/snapshots"

echo "🔍 快照对比工具"
echo "================================"
echo ""

# 检查快照目录是否存在
if [ ! -d "$SNAPSHOT_DIR" ]; then
    echo "❌ 错误：未找到快照目录。请先运行 'npm run snapshot' 生成快照。"
    exit 1
fi

# 列出所有快照文件
echo "📋 可用的快照文件："
echo ""
ls -lt "$SNAPSHOT_DIR"/*.txt 2>/dev/null | grep -v "latest.txt" | awk '{print NR". "$9}' | sed "s|$SNAPSHOT_DIR/||g"

snapshot_count=$(ls -1 "$SNAPSHOT_DIR"/*.txt 2>/dev/null | grep -v "latest.txt" | wc -l | tr -d ' ')

if [ "$snapshot_count" -lt 2 ]; then
    echo ""
    echo "⚠️  提示：需要至少 2 个快照才能进行对比。"
    echo "   当前快照数量: $snapshot_count"
    echo "   请运行 'npm run snapshot' 生成新快照。"
    exit 0
fi

echo ""
echo "================================"
echo ""
echo "💡 使用方法："
echo ""
echo "方式 1 - 对比最近两次快照："
echo "   diff \$(ls -t snapshots/*.txt | head -2 | tail -1) \$(ls -t snapshots/*.txt | head -1)"
echo ""
echo "方式 2 - 对比指定快照（替换日期）："
echo "   diff snapshots/snapshot-20241215-*.txt snapshots/snapshot-20241220-*.txt"
echo ""
echo "方式 3 - 生成变更文件列表："
echo "   diff <(cat old_snapshot.txt | grep '\\[.*\\]' | cut -d']' -f1 | cut -d'[' -f2 | sort) \\"
echo "        <(cat new_snapshot.txt | grep '\\[.*\\]' | cut -d']' -f1 | cut -d'[' -f2 | sort)"
echo ""
echo "================================"
echo ""

# 自动对比最近两次快照
LATEST_SNAPSHOT=$(ls -t "$SNAPSHOT_DIR"/*.txt | grep -v "latest.txt" | head -1)
PREVIOUS_SNAPSHOT=$(ls -t "$SNAPSHOT_DIR"/*.txt | grep -v "latest.txt" | head -2 | tail -1)

if [ -n "$LATEST_SNAPSHOT" ] && [ -n "$PREVIOUS_SNAPSHOT" ]; then
    echo "🔄 自动对比最近两次快照："
    echo ""
    echo "旧版本: $(basename $PREVIOUS_SNAPSHOT)"
    echo "新版本: $(basename $LATEST_SNAPSHOT)"
    echo ""
    echo "--- 变更概览 ---"
    echo ""
    
    # 提取文件路径并对比
    echo "📝 文件变更统计："
    
    old_files=$(grep '\[.*\]' "$PREVIOUS_SNAPSHOT" | sed 's/\[//g' | sed 's/\].*//g' | sort)
    new_files=$(grep '\[.*\]' "$LATEST_SNAPSHOT" | sed 's/\[//g' | sed 's/\].*//g' | sort)
    
    # 新增文件
    added_files=$(comm -13 <(echo "$old_files") <(echo "$new_files"))
    added_count=$(echo "$added_files" | grep -v '^$' | wc -l | tr -d ' ')
    
    # 删除文件
    deleted_files=$(comm -23 <(echo "$old_files") <(echo "$new_files"))
    deleted_count=$(echo "$deleted_files" | grep -v '^$' | wc -l | tr -d ' ')
    
    # 共同文件（可能修改）
    common_files=$(comm -12 <(echo "$old_files") <(echo "$new_files"))
    common_count=$(echo "$common_files" | grep -v '^$' | wc -l | tr -d ' ')
    
    echo "  ✅ 新增文件: $added_count 个"
    if [ "$added_count" -gt 0 ]; then
        echo "$added_files" | while read file; do
            [ -n "$file" ] && echo "     + $file"
        done
    fi
    echo ""
    
    echo "  ❌ 删除文件: $deleted_count 个"
    if [ "$deleted_count" -gt 0 ]; then
        echo "$deleted_files" | while read file; do
            [ -n "$file" ] && echo "     - $file"
        done
    fi
    echo ""
    
    echo "  📊 可能修改: $common_count 个文件"
    echo "     (需要手动对比快照文件中的行数和修改时间来确认)"
    echo ""
    
    echo "================================"
    echo ""
    echo "📄 完整差异报告（使用 diff 命令）："
    echo ""
    diff "$PREVIOUS_SNAPSHOT" "$LATEST_SNAPSHOT" | head -50
    echo ""
    echo "... (显示前50行，完整报告请运行 diff 命令) ..."
fi

