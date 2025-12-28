"use client";
import React, { useState, useEffect } from 'react';
import { CheckSquare, Square } from 'lucide-react';

const RoutineChecklist = () => {
    const [tasks, setTasks] = useState({
        session_start: [
            { id: 'mark_open', text: 'Mark New York Midnight Open (00:00)', completed: false },
            { id: 'mark_830', text: 'Mark 08:30 AM Open Level', completed: false },
            { id: 'check_news', text: 'Check Economic Calendar (Red Folder)', completed: false },
        ],
        analysis: [
            { id: 'htf_bias', text: 'Determine Daily/H4 Bias (Draw on Liquidity)', completed: false },
            { id: 'pd_array', text: 'Identify Premium/Discount Arrays', completed: false },
            { id: 'asia_range', text: 'Review Asian Range High/Low', completed: false },
        ],
        execution: [
            { id: 'wait_930', text: 'Wait for 09:30 AM Equity Open Volatility', completed: false },
            { id: 'silver_bullet', text: 'Check 10:00 AM Silver Bullet Setup', completed: false },
            { id: 'manage_risk', text: 'Confirm Risk < 1% per trade', completed: false },
        ]
    });

    const toggleTask = (category, id) => {
        setTasks(prev => ({
            ...prev,
            [category]: prev[category].map(t =>
                t.id === id ? { ...t, completed: !t.completed } : t
            )
        }));
    };

    const resetDaily = () => {
        setTasks(prev => {
            const newState = { ...prev };
            Object.keys(newState).forEach(cat => {
                newState[cat] = newState[cat].map(t => ({ ...t, completed: false }));
            });
            return newState;
        });
    };

    return (
        <div className="p-4 bg-gray-900 rounded-lg border border-gray-700 text-sm font-sans h-full overflow-y-auto">
            <div className="flex justify-between items-center mb-4 border-b border-gray-700 pb-2">
                <h3 className="text-gold font-bold uppercase tracking-wider text-xs">Daily Routine Protocol</h3>
                <button
                    onClick={resetDaily}
                    className="text-[10px] text-gray-400 hover:text-white bg-gray-800 px-2 py-1 rounded"
                >
                    Reset
                </button>
            </div>

            <div className="space-y-4">
                {Object.entries(tasks).map(([category, items]) => (
                    <div key={category}>
                        <h4 className="text-blue-400 font-semibold text-xs uppercase mb-2">
                            {category.replace('_', ' ')}
                        </h4>
                        <div className="space-y-1">
                            {items.map(item => (
                                <div
                                    key={item.id}
                                    onClick={() => toggleTask(category, item.id)}
                                    className={`flex items-start gap-2 p-2 rounded cursor-pointer transition-colors ${item.completed ? 'bg-green-900/20 text-gray-400' : 'hover:bg-gray-800 text-gray-200'
                                        }`}
                                >
                                    {item.completed ?
                                        <CheckSquare size={14} className="mt-0.5 text-green-500 shrink-0" /> :
                                        <Square size={14} className="mt-0.5 text-gray-600 shrink-0" />
                                    }
                                    <span className={item.completed ? 'line-through decoration-gray-600' : ''}>
                                        {item.text}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default RoutineChecklist;
