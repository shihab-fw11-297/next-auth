"use client";
import React, { useState, useEffect } from 'react';
import { Save, Trash2 } from 'lucide-react';

const TradingJournal = () => {
    const [entries, setEntries] = useState([]);
    const [formData, setFormData] = useState({
        pair: 'EURUSD',
        setup: '2022 Model',
        result: 'Win',
        notes: ''
    });

    // Load from local storage on mount (client-side only)
    useEffect(() => {
        const saved = localStorage.getItem('smc_journal_entries');
        if (saved) {
            try {
                setEntries(JSON.parse(saved));
            } catch (e) {
                console.error("Failed to load journal", e);
            }
        }
    }, []);

    const saveEntry = () => {
        if (!formData.notes) return;

        const newEntry = {
            id: Date.now(),
            date: new Date().toLocaleDateString(),
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            ...formData
        };

        const updated = [newEntry, ...entries];
        setEntries(updated);
        localStorage.setItem('smc_journal_entries', JSON.stringify(updated));
        setFormData(prev => ({ ...prev, notes: '' })); // Reset notes
    };

    const deleteEntry = (id) => {
        const updated = entries.filter(e => e.id !== id);
        setEntries(updated);
        localStorage.setItem('smc_journal_entries', JSON.stringify(updated));
    };

    return (
        <div className="p-4 bg-gray-900 rounded-lg border border-gray-700 text-sm font-sans flex flex-col h-full">
            <h3 className="text-gold font-bold mb-4 uppercase tracking-wider text-xs border-b border-gray-700 pb-2">Trading Journal</h3>

            {/* Input Form */}
            <div className="space-y-3 mb-6 bg-gray-800/50 p-3 rounded">
                <div className="flex gap-2">
                    <div className="flex-1">
                        <label className="block text-gray-400 text-[10px] mb-1">Pair</label>
                        <select
                            value={formData.pair}
                            onChange={e => setFormData({ ...formData, pair: e.target.value })}
                            className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-white outline-none"
                        >
                            <option>EURUSD</option>
                            <option>GBPUSD</option>
                            <option>XAUUSD</option>
                            <option>BTCUSD</option>
                            <option>ES_F</option>
                            <option>NQ_F</option>
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="block text-gray-400 text-[10px] mb-1">Setup</label>
                        <select
                            value={formData.setup}
                            onChange={e => setFormData({ ...formData, setup: e.target.value })}
                            className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-white outline-none"
                        >
                            <option>2022 Model</option>
                            <option>Silver Bullet</option>
                            <option>Turtle Soup</option>
                            <option>AMD Power of 3</option>
                            <option>Breaker Block</option>
                        </select>
                    </div>
                </div>

                <div className="flex gap-2">
                    <div className="flex-1">
                        <label className="block text-gray-400 text-[10px] mb-1">Result</label>
                        <select
                            value={formData.result}
                            onChange={e => setFormData({ ...formData, result: e.target.value })}
                            className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-white outline-none"
                        >
                            <option value="Win">Win</option>
                            <option value="Loss">Loss</option>
                            <option value="BE">Break Even</option>
                            <option value="Missed">Missed</option>
                        </select>
                    </div>
                </div>

                <div>
                    <label className="block text-gray-400 text-[10px] mb-1">Notes</label>
                    <textarea
                        value={formData.notes}
                        onChange={e => setFormData({ ...formData, notes: e.target.value })}
                        placeholder="Describe context..."
                        className="w-full bg-gray-800 border border-gray-600 rounded px-2 py-1 text-xs text-white outline-none h-16 resize-none"
                    />
                </div>

                <button
                    onClick={saveEntry}
                    className="w-full flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-600 text-white text-xs font-bold py-1.5 rounded transition-colors"
                >
                    <Save size={12} /> Log Trade
                </button>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                {entries.length === 0 && (
                    <div className="text-gray-500 text-center italic text-xs mt-4">No entries yet.</div>
                )}
                {entries.map(entry => (
                    <div key={entry.id} className="bg-gray-800 border border-gray-700 p-2 rounded text-xs relative group">
                        <div className="flex justify-between items-start mb-1">
                            <span className="font-bold text-gray-200">{entry.pair}</span>
                            <span className="text-[10px] text-gray-500">{entry.date} {entry.time}</span>
                        </div>
                        <div className="flex justify-between mb-1">
                            <span className="text-blue-300">{entry.setup}</span>
                            <span className={`font-bold px-1.5 rounded ${entry.result === 'Win' ? 'bg-green-900 text-green-400' :
                                    entry.result === 'Loss' ? 'bg-red-900 text-red-400' :
                                        'bg-gray-700 text-gray-300'
                                }`}>
                                {entry.result}
                            </span>
                        </div>
                        <p className="text-gray-400 italic line-clamp-2">{entry.notes}</p>

                        <button
                            onClick={() => deleteEntry(entry.id)}
                            className="absolute top-2 right-2 text-red-500 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-900/20 p-1 rounded"
                        >
                            <Trash2 size={12} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default TradingJournal;
