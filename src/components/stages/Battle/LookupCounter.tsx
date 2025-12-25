import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface LookupCounterProps {
    remaining: number;
    total: number;
    className?: string;
}

/**
 * 查词次数显示组件 - 组合特效版
 * 功能：能量条 + 破碎动画 + 数字震动闪烁 + 警告状态
 */
export const LookupCounter: React.FC<LookupCounterProps> = ({ remaining, total, className = '' }) => {
    const [prevRemaining, setPrevRemaining] = useState(remaining);
    const [justDecreased, setJustDecreased] = useState(false);

    // 检测次数是否递减
    useEffect(() => {
        if (remaining < prevRemaining) {
            setJustDecreased(true);
            const timer = setTimeout(() => setJustDecreased(false), 800);
            return () => clearTimeout(timer);
        }
        setPrevRemaining(remaining);
    }, [remaining, prevRemaining]);

    // 警告状态（剩余1次或0次）
    const isWarning = remaining <= 1;
    const isDanger = remaining === 0;

    return (
        <motion.div 
            className={`flex items-center gap-3 px-4 py-2 rounded-full relative ${className}`}
            style={{ 
                backgroundColor: isDanger 
                    ? 'rgba(239, 68, 68, 0.2)' 
                    : isWarning 
                    ? 'rgba(251, 146, 60, 0.2)' 
                    : 'rgba(255, 255, 255, 0.2)', 
                backdropFilter: 'blur(10px)',
                border: isDanger ? '1px solid rgba(239, 68, 68, 0.5)' : 'none',
                transition: 'all 0.3s ease'
            }}
            // 查词瞬间整体闪烁效果（所有状态）
            animate={justDecreased ? {
                backgroundColor: [
                    isDanger ? 'rgba(239, 68, 68, 0.2)' : isWarning ? 'rgba(251, 146, 60, 0.2)' : 'rgba(255, 255, 255, 0.2)',
                    'rgba(0, 180, 238, 0.4)', // 闪烁品牌蓝
                    'rgba(0, 180, 238, 0.3)',
                    isDanger ? 'rgba(239, 68, 68, 0.2)' : isWarning ? 'rgba(251, 146, 60, 0.2)' : 'rgba(255, 255, 255, 0.2)'
                ],
                scale: [1, 1.05, 1],
                boxShadow: [
                    '0 0 0 rgba(0, 180, 238, 0)',
                    '0 0 20px rgba(0, 180, 238, 0.8)',
                    '0 0 12px rgba(0, 180, 238, 0.4)',
                    '0 0 0 rgba(0, 180, 238, 0)'
                ]
            } : isWarning && !isDanger ? {
                boxShadow: [
                    '0 0 0 rgba(251, 146, 60, 0)',
                    '0 0 12px rgba(251, 146, 60, 0.6)',
                    '0 0 0 rgba(251, 146, 60, 0)'
                ]
            } : {}}
            transition={{
                duration: justDecreased ? 0.8 : 2,
                repeat: isWarning && !isDanger && !justDecreased ? Infinity : 0,
                ease: "easeInOut"
            }}
        >
            {/* 能量条（圆点） */}
            <div className="flex gap-1.5 relative">
                {Array.from({ length: total }).map((_, index) => {
                    const isActive = index < remaining;
                    const isJustRemoved = justDecreased && index === remaining;
                    
                    return (
                        <div key={index} className="relative w-2.5 h-2.5">
                            <AnimatePresence mode="wait">
                                {isActive || isJustRemoved ? (
                                    <motion.div
                                        key={`dot-${index}-active`}
                                        className="absolute inset-0 rounded-full"
                                        style={{ 
                                            backgroundColor: isDanger 
                                                ? '#EF4444' 
                                                : isWarning 
                                                ? '#FB923C' 
                                                : '#FFFFFF'
                                        }}
                                        // 震动动画（查词时）
                                        animate={justDecreased && isActive ? {
                                            x: [-2, 2, -1, 1, 0],
                                            y: [0, -1, 0, -1, 0]
                                        } : isWarning && !isDanger ? {
                                            scale: [1, 1.2, 1],
                                            opacity: [1, 0.6, 1]
                                        } : {}}
                                        transition={{
                                            duration: justDecreased ? 0.4 : 2,
                                            repeat: isWarning && !isDanger && !justDecreased ? Infinity : 0
                                        }}
                                        // 破碎消失动画（仅最后一个）
                                        exit={isJustRemoved ? {
                                            scale: [1, 1.5, 0],
                                            opacity: [1, 0.8, 0],
                                            rotate: [0, 180, 360]
                                        } : {}}
                                    />
                                ) : (
                                    // 已用完的圆点（灰色半透明）
                                    <motion.div
                                        key={`dot-${index}-inactive`}
                                        className="absolute inset-0 rounded-full"
                                        style={{ backgroundColor: 'rgba(255, 255, 255, 0.3)' }}
                                        initial={{ scale: 0, opacity: 0 }}
                                        animate={{ scale: 1, opacity: 1 }}
                                        transition={{ delay: 0.2 }}
                                    />
                                )}
                            </AnimatePresence>
                            
                            {/* 破碎粒子效果 - 增强版 */}
                            {isJustRemoved && (
                                <>
                                    {[...Array(8)].map((_, i) => (
                                        <motion.div
                                            key={`particle-${i}`}
                                            className="absolute rounded-full"
                                            style={{ 
                                                // 非警告状态使用品牌蓝，更醒目
                                                backgroundColor: isDanger ? '#EF4444' : isWarning ? '#FB923C' : '#00B4EE',
                                                width: i % 2 === 0 ? '6px' : '4px', // 不同大小的粒子
                                                height: i % 2 === 0 ? '6px' : '4px',
                                                left: '50%',
                                                top: '50%',
                                                boxShadow: `0 0 8px ${isDanger ? '#EF4444' : isWarning ? '#FB923C' : '#00B4EE'}`
                                            }}
                                            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                                            animate={{
                                                x: Math.cos((i * 45) * Math.PI / 180) * 30, // 飞得更远
                                                y: Math.sin((i * 45) * Math.PI / 180) * 30,
                                                opacity: 0,
                                                scale: 0
                                            }}
                                            transition={{ duration: 0.7, ease: "easeOut" }}
                                        />
                                    ))}
                                </>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* 数字显示（震动+闪烁） - 增强版 */}
            <div className="relative">
                <motion.span 
                    key={remaining} // 重要：数字变化时重新挂载，触发动画
                    className="text-white text-sm font-extrabold relative z-10"
                    initial={{ scale: 1 }}
                    animate={justDecreased ? {
                        scale: [1, 1.8, 1.5, 1.2, 1], // 更大的缩放
                        rotate: [-8, 8, -5, 3, 0], // 更大的摇摆
                        color: [
                            isDanger ? '#EF4444' : isWarning ? '#FB923C' : '#00B4EE', // 非警告状态闪品牌蓝
                            isDanger ? '#EF4444' : isWarning ? '#FB923C' : '#00B4EE',
                            isDanger ? '#EF4444' : isWarning ? '#FB923C' : '#FDE700', // 中间闪黄色
                            '#FFFFFF'
                        ]
                    } : isWarning && !isDanger ? {
                        scale: [1, 1.1, 1],
                    } : {}}
                    transition={{
                        duration: justDecreased ? 0.7 : 1.5,
                        repeat: isWarning && !isDanger && !justDecreased ? Infinity : 0,
                        ease: "easeOut"
                    }}
                    style={{
                        textShadow: justDecreased 
                            ? `0 0 12px ${isDanger ? 'rgba(239, 68, 68, 0.9)' : isWarning ? 'rgba(251, 146, 60, 0.8)' : 'rgba(0, 180, 238, 0.9)'}, 0 0 20px ${isDanger ? 'rgba(239, 68, 68, 0.6)' : isWarning ? 'rgba(251, 146, 60, 0.5)' : 'rgba(0, 180, 238, 0.6)'}`
                            : isDanger 
                            ? '0 0 8px rgba(239, 68, 68, 0.8)' 
                            : isWarning 
                            ? '0 0 6px rgba(251, 146, 60, 0.6)' 
                            : 'none',
                        filter: justDecreased ? 'brightness(1.3)' : 'none'
                    }}
                >
                    {remaining}/{total}
                </motion.span>

                {/* 震动波纹效果 - 增强版 */}
                <AnimatePresence>
                    {justDecreased && (
                        <>
                            {/* 第1层波纹 - 主色 */}
                            <motion.div
                                className="absolute inset-0 rounded-full border-[3px]"
                                style={{ 
                                    borderColor: isDanger ? '#EF4444' : isWarning ? '#FB923C' : '#00B4EE',
                                    boxShadow: `0 0 12px ${isDanger ? '#EF4444' : isWarning ? '#FB923C' : '#00B4EE'}`
                                }}
                                initial={{ scale: 1, opacity: 1 }}
                                animate={{ scale: 3, opacity: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.6, ease: "easeOut" }}
                            />
                            {/* 第2层波纹 - 辅色 */}
                            <motion.div
                                className="absolute inset-0 rounded-full border-[3px]"
                                style={{ 
                                    borderColor: isDanger ? '#FB923C' : isWarning ? '#FDE700' : '#FDE700',
                                    boxShadow: `0 0 10px ${isDanger ? '#FB923C' : isWarning ? '#FDE700' : '#FDE700'}`
                                }}
                                initial={{ scale: 1, opacity: 0.8 }}
                                animate={{ scale: 2.5, opacity: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.7, delay: 0.1, ease: "easeOut" }}
                            />
                            {/* 第3层波纹 - 强化外层 */}
                            <motion.div
                                className="absolute inset-0 rounded-full border-[2px]"
                                style={{ 
                                    borderColor: '#FFFFFF',
                                    boxShadow: '0 0 8px rgba(255, 255, 255, 0.8)'
                                }}
                                initial={{ scale: 1, opacity: 0.6 }}
                                animate={{ scale: 2, opacity: 0 }}
                                exit={{ opacity: 0 }}
                                transition={{ duration: 0.8, delay: 0.15, ease: "easeOut" }}
                            />
                        </>
                    )}
                </AnimatePresence>
            </div>

            {/* 危险警告图标（闪烁） */}
            {isDanger && (
                <motion.div
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 flex items-center justify-center"
                    animate={{
                        scale: [1, 1.2, 1],
                        opacity: [1, 0.6, 1]
                    }}
                    transition={{
                        duration: 1,
                        repeat: Infinity
                    }}
                >
                    <span className="text-white text-[10px] font-bold">!</span>
                </motion.div>
            )}
        </motion.div>
    );
};

