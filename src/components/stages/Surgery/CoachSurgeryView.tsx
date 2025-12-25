import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { useGameStore, SentenceChunk } from '../../../../store';
import { VideoWindow } from '../../shared/VideoWindow';
import {
    Eye, Sparkles, CheckCircle2, Zap, Loader2, Clock, Scissors
} from 'lucide-react';

// 教学剧本配置
interface ScriptStep {
    jarvisMessage: string;
    taskTitle: string;
    taskContent: string;
    taskType: 'voice' | 'action' | 'demo';  // voice=语音, action=学生动作, demo=老师示范
    expectedResponse?: string;
}

const SURGERY_SCRIPT: ScriptStep[] = [
    {
        jarvisMessage: '好的，我们开始！先通过提问了解学生对句子的初步理解吧~',
        taskTitle: '老师发布了任务',
        taskContent: '请告诉我你对这个句子的理解',
        taskType: 'voice',
        expectedResponse: '这个句子太长了还有生词有点看不懂'
    },
    {
        jarvisMessage: '学生反馈：句子太长，有生词看不懂。\n\n**话术**："没关系！我们来一步一步拆解。先找找这个句子的主语是谁？谁在执行动作？"',
        taskTitle: '老师发布了任务',
        taskContent: '这个句子的主语是谁？',
        taskType: 'voice',
        expectedResponse: '主语是The coach'
    },
    {
        jarvisMessage: '🎉 学生已确认主语是The coach，理解正确！\n\n**话术**："对哦！主语就是 **The coach**。现在我来示范一下，把修饰语去掉，看看句子会变成什么样~"\n\n👆 请点击下方按钮移除定语从句作为示范',
        taskTitle: '老师示范',
        taskContent: '一键移除定语从句（示范）',
        taskType: 'demo'
    },
    {
        jarvisMessage: '✅ 示范完成！句子变清晰了。\n\n**话术**："看，去掉修饰成分后，句子核心是 **The coach won awards.** 现在轮到你来试试，把剩下的修饰语也去掉！"',
        taskTitle: '老师发布了任务',
        taskContent: '现在请你尝试移除剩余的修饰语',
        taskType: 'action'
    },
    {
        jarvisMessage: '⭐ 太棒了！学生完成了切句练习。\n\n**话术**："非常好！你已经掌握了识别句子主干的方法。记住：找主语、谓语、宾语，把修饰成分剥离，句子就清晰了！"',
        taskTitle: '✅ 完成',
        taskContent: '本句教学完成，可进入下一阶段',
        taskType: 'voice'
    }
];

/**
 * 教师端难句拆解组件 - 包含老师示范环节
 */
export const CoachSurgeryView: React.FC<{ isEmbedded?: boolean }> = ({ isEmbedded }) => {
    const {
        surgeryChunks,
        removeChunk,
        setStage,
        surgeryStudentResponse,
        surgeryWaitingForStudent,
        publishSurgeryTask,
        clearSurgeryTask,
        setSurgeryStudentInteractive
    } = useGameStore();

    const [currentStep, setCurrentStep] = useState(0);
    interface Message {
        id: number;
        type: 'jarvis' | 'student' | 'system';
        content: string;
        studentName?: string;
    }
    const [messages, setMessages] = useState<Message[]>([
        { id: 1, type: 'jarvis', content: SURGERY_SCRIPT[0].jarvisMessage }
    ]);
    const [activeTab, setActiveTab] = useState<'chat' | 'plan'>('chat');
    const [showLabels, setShowLabels] = useState(false);
    const [demoCompleted, setDemoCompleted] = useState(false);

    const currentScript = SURGERY_SCRIPT[currentStep] || SURGERY_SCRIPT[SURGERY_SCRIPT.length - 1];

    // 监听学生回复
    useEffect(() => {
        if (surgeryStudentResponse && !surgeryWaitingForStudent) {
            const studentReply: Message = {
                id: messages.length + 1,
                type: 'student',
                content: surgeryStudentResponse,
                studentName: 'Alex'
            };
            setMessages(prev => [...prev, studentReply]);
            clearSurgeryTask();

            setTimeout(() => {
                const nextStep = currentStep + 1;
                if (nextStep < SURGERY_SCRIPT.length) {
                    setCurrentStep(nextStep);
                    const nextJarvis: Message = {
                        id: messages.length + 2,
                        type: 'jarvis',
                        content: SURGERY_SCRIPT[nextStep].jarvisMessage
                    };
                    setMessages(prev => [...prev, nextJarvis]);
                    setDemoCompleted(false);
                }
            }, 500);
        }
    }, [surgeryStudentResponse, surgeryWaitingForStudent]);

    // 老师示范 - 移除定语从句
    const handleTeacherDemo = () => {
        // 找到定语从句并移除
        const modifierChunk = surgeryChunks.find(c => c.text === 'that trained our team for three years');
        if (modifierChunk) {
            removeChunk(modifierChunk.id);
        }
        setShowLabels(true);
        setDemoCompleted(true);

        // 添加系统消息
        const systemMsg: Message = {
            id: messages.length + 1,
            type: 'system',
            content: '✂️ 老师已移除定语从句作为示范'
        };
        setMessages(prev => [...prev, systemMsg]);
    };

    // 示范完成后进入下一步
    const handleDemoComplete = () => {
        const nextStep = currentStep + 1;
        if (nextStep < SURGERY_SCRIPT.length) {
            setCurrentStep(nextStep);
            const nextJarvis: Message = {
                id: messages.length + 1,
                type: 'jarvis',
                content: SURGERY_SCRIPT[nextStep].jarvisMessage
            };
            setMessages(prev => [...prev, nextJarvis]);
            setDemoCompleted(false);
        }
    };

    // 发布任务
    const handleConfirmTask = () => {
        const script = currentScript;

        publishSurgeryTask({
            title: script.taskTitle,
            content: script.taskContent,
            type: script.taskType === 'action' ? 'action' : 'voice'
        });

        if (script.taskType === 'action') {
            setSurgeryStudentInteractive(true);
            setShowLabels(true);
        }

        const systemMsg: Message = {
            id: messages.length + 1,
            type: 'system',
            content: '📤 任务已发布给学生，等待回复中...'
        };
        setMessages(prev => [...prev, systemMsg]);

        if (currentStep === SURGERY_SCRIPT.length - 1) {
            setTimeout(() => setStage('review'), 1000);
        }
    };

    // 句子成分标签
    const chunkLabels: Record<string, { label: string; color: string }> = {
        'The coach': { label: '主语', color: '#EF4444' },
        'that trained our team for three years': { label: '定语从句', color: '#8B5CF6' },
        'won': { label: '谓语', color: '#10B981' },
        'many national': { label: '定语', color: '#06B6D4' },
        'awards.': { label: '宾语', color: '#3B82F6' }
    };

    return (
        <main
            className="h-full w-full flex p-6 gap-6 overflow-hidden"
            style={{
                background: 'linear-gradient(135deg, rgba(0, 180, 238, 0.08) 0%, rgba(0, 180, 238, 0.12) 40%, rgba(253, 231, 0, 0.1) 70%, rgba(253, 231, 0, 0.15) 100%)'
            }}
        >
            {/* 左侧句子区域 */}
            <div className="flex-[7] flex items-center justify-center relative overflow-hidden">
                <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur border px-5 py-2 rounded-full shadow-sm text-sm font-bold flex items-center gap-2 z-10"
                    style={{ borderColor: 'rgba(0, 180, 238, 0.2)' }}>
                    <Eye size={16} className="text-slate-400" />
                    <span className="text-slate-600">观察模式</span>
                </div>

                <div className="relative z-10 w-full max-w-5xl px-8">
                    <LayoutGroup id="coach-sentence">
                        <motion.div layout className="flex flex-wrap justify-center items-center gap-x-3 gap-y-6">
                            <AnimatePresence mode="popLayout">
                                {surgeryChunks.filter(c => !c.isRemoved).map(c => {
                                    const labelInfo = showLabels ? chunkLabels[c.text] : null;
                                    return (
                                        <motion.div
                                            layout
                                            key={c.id}
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1 }}
                                            exit={{ y: -30, opacity: 0, scale: 0.7, transition: { duration: 0.3 } }}
                                            className="relative"
                                        >
                                            {labelInfo && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 5 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded text-[10px] font-bold text-white whitespace-nowrap"
                                                    style={{ backgroundColor: labelInfo.color }}
                                                >
                                                    {labelInfo.label}
                                                </motion.div>
                                            )}
                                            <div
                                                className={`px-3 py-2 rounded-xl text-3xl md:text-4xl font-serif font-bold tracking-tight ${c.type === 'core' ? 'text-slate-900' : 'text-slate-700'}`}
                                                style={{
                                                    backgroundColor: showLabels && labelInfo ? `${labelInfo.color}15` : 'transparent',
                                                    border: showLabels && labelInfo ? `2px solid ${labelInfo.color}40` : 'none'
                                                }}
                                            >
                                                {c.text}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                        </motion.div>
                    </LayoutGroup>

                    <motion.div className="mt-12 text-center text-slate-500 text-base font-medium">
                        <div className="flex items-center justify-center gap-2">
                            <Eye size={16} style={{ color: '#00B4EE' }} />
                            <span>观察学生操作</span>
                        </div>
                    </motion.div>
                </div>
            </div>

            {/* 右侧 Jarvis 面板 */}
            <div className="flex-[3] flex flex-col gap-4 h-full overflow-hidden">
                <VideoWindow
                    layoutId="coach-video"
                    className="relative w-full shrink-0 rounded-2xl shadow-2xl"
                    style={{ border: '2px solid rgba(0, 180, 238, 0.3)' }}
                />

                <div
                    className="flex-1 bg-white rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-0"
                    style={{ border: '1px solid rgba(0, 180, 238, 0.25)' }}
                >
                    {/* 标题 */}
                    <div className="px-4 py-3 border-b border-slate-100 shrink-0">
                        <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                                    style={{ background: 'linear-gradient(135deg, #00B4EE 0%, #0088CC 100%)' }}>
                                    <Zap size={14} className="text-white" />
                                </div>
                                <span className="text-sm font-bold text-slate-800">Jarvis 助教</span>
                            </div>
                        </div>
                        <div className="flex gap-4 text-xs">
                            <button onClick={() => setActiveTab('chat')} className={`font-bold ${activeTab === 'chat' ? 'text-[#00B4EE]' : 'text-slate-400'}`}>实时对话</button>
                            <button onClick={() => setActiveTab('plan')} className={`font-bold ${activeTab === 'plan' ? 'text-[#00B4EE]' : 'text-slate-400'}`}>教学计划</button>
                        </div>
                    </div>

                    {/* 内容 */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
                        {activeTab === 'chat' ? (
                            <>
                                {messages.map((msg) => (
                                    <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={msg.type === 'student' ? 'flex justify-end' : ''}>
                                        {msg.type === 'jarvis' && (
                                            <div className="space-y-2">
                                                <div className="flex items-center gap-1.5">
                                                    <div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #00B4EE 0%, #0088CC 100%)' }}>
                                                        <Sparkles size={10} className="text-white" />
                                                    </div>
                                                    <span className="text-[10px] font-bold" style={{ color: '#00B4EE' }}>Jarvis</span>
                                                </div>
                                                <div className="px-4 py-3 rounded-2xl rounded-tl-sm text-sm text-slate-700 leading-relaxed" style={{ backgroundColor: 'rgba(0, 180, 238, 0.08)' }}
                                                    dangerouslySetInnerHTML={{ __html: msg.content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/\n/g, '<br/>') }}
                                                />
                                            </div>
                                        )}
                                        {msg.type === 'student' && (
                                            <div className="max-w-[80%]">
                                                <div className="flex items-center justify-end gap-1.5 mb-1">
                                                    <span className="text-[10px] font-bold text-slate-500">{msg.studentName}</span>
                                                </div>
                                                <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm text-sm text-slate-700" style={{ backgroundColor: '#F1F5F9' }}>{msg.content}</div>
                                            </div>
                                        )}
                                        {msg.type === 'system' && (
                                            <div className="text-center">
                                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium text-slate-500 bg-slate-100">
                                                    <Clock size={12} />{msg.content}
                                                </span>
                                            </div>
                                        )}
                                    </motion.div>
                                ))}

                                {surgeryWaitingForStudent && (
                                    <div className="flex justify-center">
                                        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-amber-50 border border-amber-200">
                                            <Loader2 size={14} className="text-amber-500 animate-spin" />
                                            <span className="text-xs font-medium text-amber-700">学生正在回答中...</span>
                                        </div>
                                    </div>
                                )}

                                {/* 任务卡片 */}
                                {!surgeryWaitingForStudent && currentStep < SURGERY_SCRIPT.length && (
                                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-4">
                                        <div className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(0, 180, 238, 0.3)' }}>
                                            <div className="px-4 py-2 flex items-center gap-2" style={{ backgroundColor: currentScript.taskType === 'demo' ? 'rgba(139, 92, 246, 0.1)' : 'rgba(0, 180, 238, 0.1)' }}>
                                                {currentScript.taskType === 'demo' ? <Scissors size={14} style={{ color: '#8B5CF6' }} /> : <Zap size={14} style={{ color: '#00B4EE' }} />}
                                                <span className="text-xs font-bold" style={{ color: currentScript.taskType === 'demo' ? '#8B5CF6' : '#00B4EE' }}>
                                                    {currentScript.taskType === 'demo' ? '老师示范' : `待发布任务 (${currentStep + 1})`}
                                                </span>
                                            </div>
                                            <div className="px-4 py-3 bg-white">
                                                <p className="text-sm text-slate-700 font-medium">{currentScript.taskContent}</p>
                                                {currentScript.taskType === 'demo' && <p className="text-xs text-purple-500 mt-1">👆 点击下方按钮进行示范</p>}
                                                {currentScript.taskType === 'action' && <p className="text-xs text-slate-500 mt-1">💡 此任务将让学生自己操作句子</p>}
                                            </div>

                                            {/* 按钮根据类型显示 */}
                                            {currentScript.taskType === 'demo' ? (
                                                !demoCompleted ? (
                                                    <button onClick={handleTeacherDemo} className="w-full py-3 font-bold text-sm text-white flex items-center justify-center gap-2" style={{ backgroundColor: '#8B5CF6' }}>
                                                        <Scissors size={16} /><span>移除定语从句（示范）</span>
                                                    </button>
                                                ) : (
                                                    <button onClick={handleDemoComplete} className="w-full py-3 font-bold text-sm text-white flex items-center justify-center gap-2" style={{ backgroundColor: '#10B981' }}>
                                                        <CheckCircle2 size={16} /><span>示范完成，进入下一步</span>
                                                    </button>
                                                )
                                            ) : (
                                                <button onClick={handleConfirmTask} className="w-full py-3 font-bold text-sm text-white flex items-center justify-center gap-2" style={{ backgroundColor: '#00B4EE' }}>
                                                    <CheckCircle2 size={16} /><span>确认发布给学生</span>
                                                </button>
                                            )}
                                        </div>
                                    </motion.div>
                                )}
                            </>
                        ) : (
                            <div className="space-y-3">
                                {SURGERY_SCRIPT.map((step, idx) => (
                                    <div key={idx} className={`p-3 rounded-xl border ${idx === currentStep ? 'border-[#00B4EE] bg-[#00B4EE]/5' : idx < currentStep ? 'border-green-200 bg-green-50' : 'border-slate-100 bg-slate-50'}`}>
                                        <div className="flex items-center gap-2 mb-1">
                                            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${idx < currentStep ? 'bg-green-500 text-white' : idx === currentStep ? 'bg-[#00B4EE] text-white' : 'bg-slate-200 text-slate-500'}`}>
                                                {idx < currentStep ? '✓' : idx + 1}
                                            </div>
                                            <span className="text-xs font-bold text-slate-700">步骤 {idx + 1}</span>
                                            <span className={`text-[10px] px-1.5 py-0.5 rounded ${step.taskType === 'voice' ? 'bg-amber-100 text-amber-700' : step.taskType === 'demo' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                                                {step.taskType === 'voice' ? '语音' : step.taskType === 'demo' ? '老师示范' : '学生操作'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-600 pl-7">{step.taskContent}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
};
