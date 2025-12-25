import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { useGameStore, SentenceChunk } from '../../../../store';
import { VideoWindow } from '../../shared/VideoWindow';
import { Eye, Send, Sparkles, Zap, Mic, Square, CheckCircle2 } from 'lucide-react';

interface Message {
    id: number;
    type: 'jarvis' | 'student';
    content: string;
    timestamp: string;
}

const STUDENT_QUICK_REPLIES = [
    '这个句子太长了还有生词有点看不懂',
    '我理解了是生物可降解的意思',
    '主语是The coach',
    '是是是'
];

/**
 * 学生端难句拆解组件
 */
export const StudentSurgeryView: React.FC<{ isEmbedded?: boolean }> = ({ isEmbedded }) => {
    const {
        surgeryChunks,
        removeChunk,
        triggerChunkShake,
        surgeryPublishedTask,
        surgeryStudentInteractive,
        submitSurgeryResponse
    } = useGameStore();

    const [inputValue, setInputValue] = useState('');
    const [messages, setMessages] = useState<Message[]>([
        { id: 1, type: 'jarvis', content: '欢迎来到难句拆解！等待老师发布任务...', timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }
    ]);

    const [showTaskPopup, setShowTaskPopup] = useState(false);
    const [localTask, setLocalTask] = useState<{ title: string; content: string; type: 'voice' | 'action' } | null>(null);
    const [taskProgress, setTaskProgress] = useState(0);

    const [isRecording, setIsRecording] = useState(false);
    const [showRecordingUI, setShowRecordingUI] = useState(false);
    const [recordingQuestion, setRecordingQuestion] = useState('');

    const [showLabels, setShowLabels] = useState(false);

    // 学生切句完成后的提交按钮状态
    const [showSubmitButton, setShowSubmitButton] = useState(false);
    const [removedCount, setRemovedCount] = useState(0);

    // 监听教师发布的任务
    useEffect(() => {
        if (surgeryPublishedTask && surgeryPublishedTask !== localTask) {
            setLocalTask(surgeryPublishedTask);
            setShowTaskPopup(true);
            setTaskProgress(prev => prev + 1);
        }
    }, [surgeryPublishedTask, localTask]);

    // 监听学生交互模式
    useEffect(() => {
        if (surgeryStudentInteractive) {
            setShowLabels(true);
        }
    }, [surgeryStudentInteractive]);

    // 监听修饰语移除数量
    useEffect(() => {
        const removed = surgeryChunks.filter(c => c.isRemoved && c.type === 'modifier').length;
        setRemovedCount(removed);
        // 如果学生在交互模式下移除了至少一个修饰语，显示提交按钮
        if (surgeryStudentInteractive && removed > 0) {
            setShowSubmitButton(true);
        }
    }, [surgeryChunks, surgeryStudentInteractive]);

    const handleChunkClick = (chunk: SentenceChunk) => {
        if (!surgeryStudentInteractive) return;
        if (chunk.type === 'modifier') {
            removeChunk(chunk.id);
        } else {
            triggerChunkShake(chunk.id);
        }
    };

    const handleStartTask = () => {
        setShowTaskPopup(false);

        if (localTask?.type === 'voice') {
            setShowRecordingUI(true);
            setRecordingQuestion(localTask.content);
            setShowLabels(true);
            setMessages(prev => [...prev, { id: prev.length + 1, type: 'jarvis', content: `任务开始：${localTask.content}`, timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }]);
        } else if (localTask?.type === 'action') {
            setMessages(prev => [...prev, { id: prev.length + 1, type: 'jarvis', content: `任务开始：${localTask.content}，点击句子中的修饰语来移除它们！`, timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }]);
            setShowSubmitButton(false);
        }
    };

    const handleStartRecording = () => setIsRecording(true);

    const handleStopRecording = () => {
        setIsRecording(false);
        setShowRecordingUI(false);
        const randomReply = STUDENT_QUICK_REPLIES[Math.floor(Math.random() * STUDENT_QUICK_REPLIES.length)];
        setMessages(prev => [...prev, { id: prev.length + 1, type: 'student', content: randomReply, timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }]);
        submitSurgeryResponse(randomReply);
        setTimeout(() => {
            setMessages(prev => [...prev, { id: prev.length + 1, type: 'jarvis', content: '很好！你的回答已经提交给老师了。等待老师的下一步指导...', timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }]);
        }, 800);
    };

    // 提交切句结果
    const handleSubmitCutting = () => {
        setShowSubmitButton(false);
        const response = `已完成切句，移除了 ${removedCount} 个修饰成分`;
        setMessages(prev => [...prev, { id: prev.length + 1, type: 'student', content: response, timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }]);
        submitSurgeryResponse(response);
        setTimeout(() => {
            setMessages(prev => [...prev, { id: prev.length + 1, type: 'jarvis', content: '太棒了！你已经完成了切句练习。等待老师的总结...', timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }]);
        }, 800);
    };

    const handleSendMessage = () => {
        if (!inputValue.trim()) return;
        setMessages(prev => [...prev, { id: prev.length + 1, type: 'student', content: inputValue, timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }]);
        submitSurgeryResponse(inputValue);
        setInputValue('');
    };

    const handleQuickReply = (reply: string) => {
        setMessages(prev => [...prev, { id: prev.length + 1, type: 'student', content: reply, timestamp: new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }]);
        submitSurgeryResponse(reply);
    };

    const chunkLabels: Record<string, { label: string; color: string }> = {
        'The coach': { label: '主语', color: '#EF4444' },
        'that trained our team for three years': { label: '定语从句', color: '#8B5CF6' },
        'won': { label: '谓语', color: '#10B981' },
        'many national': { label: '定语', color: '#06B6D4' },
        'awards.': { label: '宾语', color: '#3B82F6' }
    };

    return (
        <main className="h-full w-full flex p-6 gap-6 overflow-hidden relative"
            style={{ background: 'linear-gradient(135deg, rgba(0, 180, 238, 0.08) 0%, rgba(0, 180, 238, 0.12) 40%, rgba(253, 231, 0, 0.1) 70%, rgba(253, 231, 0, 0.15) 100%)' }}>

            {/* 左侧句子区域 */}
            <div className="flex-[7] flex flex-col items-center justify-center relative overflow-hidden">
                <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur border px-5 py-2 rounded-full shadow-sm text-sm font-bold text-slate-700 flex items-center gap-2 z-10"
                    style={{ borderColor: 'rgba(0, 180, 238, 0.2)' }}>
                    <Eye size={16} className="text-slate-400" />
                    <span>观察模式</span>
                </div>

                <div className="relative z-10 w-full max-w-5xl">
                    <LayoutGroup id="student-sentence">
                        <motion.div layout className="flex flex-wrap justify-center items-center gap-x-3 gap-y-6">
                            <AnimatePresence mode="popLayout">
                                {surgeryChunks.filter(c => !c.isRemoved).map((chunk) => {
                                    const labelInfo = showLabels ? chunkLabels[chunk.text] : null;
                                    return (
                                        <motion.div layout key={chunk.id}
                                            initial={{ opacity: 0, scale: 0.8 }}
                                            animate={{ opacity: 1, scale: 1, x: chunk.shake ? [0, -5, 5, -5, 5, 0] : 0 }}
                                            exit={{ y: -50, opacity: 0, scale: 0.8, transition: { duration: 0.3 } }}
                                            onClick={() => handleChunkClick(chunk)}
                                            className="relative">
                                            {labelInfo && (
                                                <motion.div initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }}
                                                    className="absolute -top-6 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded text-[10px] font-bold text-white whitespace-nowrap"
                                                    style={{ backgroundColor: labelInfo.color }}>{labelInfo.label}</motion.div>
                                            )}
                                            <div className={`px-3 py-2 rounded-xl text-4xl md:text-5xl lg:text-6xl font-serif font-bold tracking-tight
                                                ${surgeryStudentInteractive && chunk.type === 'modifier' ? 'cursor-pointer hover:bg-white/60 hover:shadow-lg' : 'cursor-default'}
                                                ${chunk.type === 'core' ? 'text-slate-900' : 'text-slate-700'} ${chunk.shake ? '!text-red-500' : ''}`}
                                                style={{ backgroundColor: showLabels && labelInfo ? `${labelInfo.color}15` : 'transparent', border: showLabels && labelInfo ? `2px solid ${labelInfo.color}40` : 'none' }}>
                                                {chunk.text}
                                            </div>
                                        </motion.div>
                                    );
                                })}
                            </AnimatePresence>
                        </motion.div>
                    </LayoutGroup>

                    {/* 录音 UI */}
                    {showRecordingUI && (
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 flex flex-col items-center">
                            <p className="text-slate-600 text-base mb-4">{recordingQuestion}</p>
                            {!isRecording ? (
                                <button onClick={handleStartRecording} className="px-6 py-3 rounded-full font-bold text-white flex items-center gap-2 shadow-lg" style={{ backgroundColor: '#10B981' }}>
                                    <Mic size={18} /><span>开始录音</span>
                                </button>
                            ) : (
                                <button onClick={handleStopRecording} className="px-6 py-3 rounded-full font-bold text-white flex items-center gap-2 shadow-lg animate-pulse" style={{ backgroundColor: '#EF4444' }}>
                                    <Square size={18} /><span>停止录音</span>
                                </button>
                            )}
                        </motion.div>
                    )}

                    {/* 提交切句按钮 */}
                    {showSubmitButton && surgeryStudentInteractive && (
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-8 flex flex-col items-center">
                            <p className="text-slate-600 text-sm mb-3">已移除 {removedCount} 个修饰成分</p>
                            <button onClick={handleSubmitCutting}
                                className="px-8 py-3 rounded-full font-bold text-white flex items-center gap-2 shadow-lg hover:shadow-xl transition-all"
                                style={{ backgroundColor: '#10B981' }}>
                                <CheckCircle2 size={18} />
                                <span>提交</span>
                            </button>
                        </motion.div>
                    )}

                    {!showRecordingUI && !showSubmitButton && (
                        <motion.div className="mt-12 text-center text-slate-500 text-base font-medium">
                            {surgeryStudentInteractive ? '点击修饰语来移除它们！' : '等待教师指令...'}
                        </motion.div>
                    )}
                </div>
            </div>

            {/* 右侧消息面板 */}
            <div className="flex-[3] flex flex-col gap-4 h-full overflow-hidden">
                <VideoWindow layoutId="student-video" className="relative w-full shrink-0 rounded-2xl shadow-2xl" placeholderText="老师视频连线中..." style={{ border: '2px solid rgba(0, 180, 238, 0.3)' }} />

                <div className="flex-1 bg-white rounded-2xl shadow-sm flex flex-col overflow-hidden min-h-0" style={{ border: '1px solid rgba(0, 180, 238, 0.25)' }}>
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between shrink-0">
                        <span className="text-sm font-bold text-slate-700">互动消息</span>
                        <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
                    </div>

                    <div className="flex-1 p-4 overflow-y-auto space-y-3 min-h-0">
                        {messages.map((msg) => (
                            <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`flex ${msg.type === 'student' ? 'justify-end' : 'justify-start'}`}>
                                {msg.type === 'jarvis' ? (
                                    <div className="max-w-[85%]">
                                        <div className="flex items-center gap-1.5 mb-1">
                                            <div className="w-5 h-5 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #00B4EE 0%, #0088CC 100%)' }}>
                                                <Sparkles size={10} className="text-white" />
                                            </div>
                                            <span className="text-[10px] font-bold" style={{ color: '#00B4EE' }}>Jarvis</span>
                                            <span className="text-[10px] text-slate-400">{msg.timestamp}</span>
                                        </div>
                                        <div className="px-4 py-3 rounded-2xl rounded-tl-sm text-sm text-slate-700 leading-relaxed" style={{ backgroundColor: 'rgba(0, 180, 238, 0.08)' }}>{msg.content}</div>
                                    </div>
                                ) : (
                                    <div className="max-w-[85%]">
                                        <div className="px-4 py-3 rounded-2xl rounded-tr-sm text-sm text-white leading-relaxed" style={{ backgroundColor: '#00B4EE' }}>{msg.content}</div>
                                    </div>
                                )}
                            </motion.div>
                        ))}

                        <div className="flex flex-wrap gap-2 mt-2">
                            {STUDENT_QUICK_REPLIES.map((reply, idx) => (
                                <button key={idx} onClick={() => handleQuickReply(reply)}
                                    className="px-3 py-1.5 text-xs rounded-full transition-all hover:shadow-md"
                                    style={{ backgroundColor: 'rgba(0, 180, 238, 0.1)', color: '#00B4EE', border: '1px solid rgba(0, 180, 238, 0.3)' }}>
                                    {reply.length > 12 ? reply.slice(0, 12) + '...' : reply}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="p-3 border-t border-slate-100 shrink-0">
                        <div className="flex items-center gap-2">
                            <input type="text" value={inputValue} onChange={(e) => setInputValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                placeholder="输入消息..." className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-full text-sm outline-none focus:border-[#00B4EE]" />
                            <button onClick={handleSendMessage} disabled={!inputValue.trim()} className="w-10 h-10 rounded-full flex items-center justify-center disabled:opacity-40" style={{ backgroundColor: '#00B4EE' }}>
                                <Send size={16} className="text-white" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* 任务弹窗 */}
            <AnimatePresence>
                {showTaskPopup && localTask && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 bg-black/30 flex items-center justify-center z-50">
                        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white rounded-2xl shadow-2xl w-[400px] overflow-hidden">
                            <div className="px-5 py-4 flex items-center gap-3" style={{ backgroundColor: 'rgba(0, 180, 238, 0.1)' }}>
                                <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #00B4EE 0%, #0088CC 100%)' }}>
                                    <Zap size={20} className="text-white" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-slate-800">{localTask.title}</h3>
                                    <p className="text-xs text-slate-500">{localTask.type === 'voice' ? '语音回答' : '动作任务'}</p>
                                </div>
                            </div>
                            <div className="px-5 py-4"><p className="text-slate-700 leading-relaxed">{localTask.content}</p></div>
                            <div className="px-5 pb-5">
                                <button onClick={handleStartTask} className="w-full py-3.5 rounded-xl font-bold text-white text-base flex items-center justify-center gap-2" style={{ backgroundColor: '#00B4EE' }}>开始任务</button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </main>
    );
};
