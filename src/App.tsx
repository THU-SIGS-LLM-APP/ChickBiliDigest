import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  History, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  Plus, 
  X, 
  ExternalLink,
  RefreshCw,
  LayoutDashboard
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Utility for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface UserPreference {
  tags: string[];
  creators: string[];
  keywords: string[];
  negativeKeywords: string[];
  excludedCreators: string[];
  fetchTime: string;
  maxResults: number;
}

interface Digest {
  id: number;
  date: string;
  content: string;
  videoCount: number;
}

interface VideoItem {
  bvid: string;
  title: string;
  creator: string;
  description: string;
  tags: string[];
  publishTime: number;
  url: string;
  viewCount: number;
  likeCount: number;
  score?: number;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'settings' | 'history'>('dashboard');
  const [preferences, setPreferences] = useState<UserPreference | null>(null);
  const [digests, setDigests] = useState<Digest[]>([]);
  const [recentVideos, setRecentVideos] = useState<VideoItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRunning, setIsRunning] = useState(false);
  const [toast, setToast] = useState<{ message: string, type: 'error' | 'success' } | null>(null);

  const showToast = (message: string, type: 'error' | 'success' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [prefsRes, digestsRes, videosRes] = await Promise.all([
        fetch('/api/preferences'),
        fetch('/api/digests'),
        fetch('/api/videos/recent')
      ]);
      
      const prefs = await prefsRes.json();
      const digests = await digestsRes.json();
      const videos = await videosRes.json();
      
      setPreferences(prefs);
      setDigests(digests);
      setRecentVideos(videos);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRunNow = async () => {
    setIsRunning(true);
    try {
      const res = await fetch('/api/run-now', { method: 'POST' });
      const data = await res.json();
      if (res.ok) {
        showToast(`Successfully fetched ${data.count} videos!`, 'success');
        await fetchData();
      } else {
        showToast(data.error || 'Fetch failed. Please check your keywords and tags.', 'error');
      }
    } catch (error) {
      showToast('Network error. Failed to connect to server.', 'error');
      console.error('Run failed:', error);
    } finally {
      setIsRunning(false);
    }
  };

  const savePreferences = async (newPrefs: UserPreference) => {
    try {
      const res = await fetch('/api/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPrefs)
      });
      if (res.ok) {
        showToast('Preferences saved successfully!', 'success');
        setPreferences(newPrefs);
      } else {
        showToast('Failed to save preferences.', 'error');
      }
    } catch (error) {
      showToast('Network error. Failed to save preferences.', 'error');
      console.error('Save failed:', error);
    }
  };

  if (isLoading && !preferences) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <RefreshCw className="w-8 h-8 animate-spin text-neutral-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans">
      {/* Navigation */}
      <nav className="bg-white border-b border-neutral-200 sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-neutral-900 rounded-lg flex items-center justify-center">
              <Play className="w-4 h-4 text-white fill-current" />
            </div>
            <h1 className="font-bold text-xl tracking-tight">BiliDigest</h1>
          </div>
          
          <div className="flex items-center gap-1 bg-neutral-100 p-1 rounded-xl">
            <TabButton 
              active={activeTab === 'dashboard'} 
              onClick={() => setActiveTab('dashboard')}
              icon={<LayoutDashboard className="w-4 h-4" />}
              label="Dashboard"
            />
            <TabButton 
              active={activeTab === 'history'} 
              onClick={() => setActiveTab('history')}
              icon={<History className="w-4 h-4" />}
              label="History"
            />
            <TabButton 
              active={activeTab === 'settings'} 
              onClick={() => setActiveTab('settings')}
              icon={<Settings className="w-4 h-4" />}
              label="Settings"
            />
          </div>
        </div>
      </nav>

      <main className="max-w-5xl mx-auto px-4 py-8">
        <AnimatePresence mode="wait">
          {/* Toast Notification */}
          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -20, x: '-50%' }}
                animate={{ opacity: 1, y: 20, x: '-50%' }}
                exit={{ opacity: 0, y: -20, x: '-50%' }}
                className={cn(
                  "fixed top-0 left-1/2 z-50 px-6 py-3 rounded-2xl shadow-xl flex items-center gap-3 font-bold text-white",
                  toast.type === 'error' ? "bg-red-500" : "bg-emerald-500"
                )}
              >
                {toast.type === 'error' ? <AlertCircle className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
                {toast.message}
              </motion.div>
            )}
          </AnimatePresence>

          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Hero Section */}
              <div className="bg-white rounded-3xl p-8 border border-neutral-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight mb-2">Welcome back!</h2>
                  <p className="text-neutral-500">
                    Your next digest is scheduled for <span className="font-medium text-neutral-900">{preferences?.fetchTime}</span>.
                  </p>
                </div>
                <button
                  onClick={handleRunNow}
                  disabled={isRunning}
                  className={cn(
                    "px-6 py-3 rounded-2xl font-semibold flex items-center justify-center gap-2 transition-all",
                    isRunning 
                      ? "bg-neutral-100 text-neutral-400 cursor-not-allowed" 
                      : "bg-neutral-900 text-white hover:bg-neutral-800 active:scale-95"
                  )}
                >
                  {isRunning ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4 fill-current" />}
                  {isRunning ? "Fetching..." : "Run Fetch Now"}
                </button>
              </div>

              {/* Latest Digest */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                  <h3 className="text-xl font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    Latest Recommendations
                  </h3>
                  
                  {recentVideos.length > 0 ? (
                    <div className="grid grid-cols-1 gap-4">
                      {recentVideos.map((video: any) => (
                        <VideoCard key={video.bvid} video={video} />
                      ))}
                    </div>
                  ) : (
                    <div className="bg-white rounded-2xl p-12 border border-dashed border-neutral-300 text-center">
                      <p className="text-neutral-400">No videos found yet. Try running a fetch!</p>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <h3 className="text-xl font-bold">Quick Stats</h3>
                  <div className="bg-white rounded-2xl p-6 border border-neutral-200 space-y-4">
                    <StatItem label="Active Tags" value={preferences?.tags.length || 0} />
                    <StatItem label="Followed Creators" value={preferences?.creators.length || 0} />
                    <StatItem label="Total Digests" value={digests.length} />
                  </div>

                  <div className="bg-neutral-900 rounded-2xl p-6 text-white">
                    <h4 className="font-bold mb-2">Pro Tip</h4>
                    <p className="text-neutral-400 text-sm leading-relaxed">
                      Add more specific keywords to improve the ranking accuracy. Negative keywords will hide unwanted content.
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <SettingsPage preferences={preferences!} onSave={savePreferences} />
            </motion.div>
          )}

          {activeTab === 'history' && (
            <motion.div
              key="history"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <h2 className="text-2xl font-bold">Digest History</h2>
              <div className="grid grid-cols-1 gap-4">
                {digests.map(digest => (
                  <div key={digest.id} className="bg-white rounded-2xl p-6 border border-neutral-200 flex items-center justify-between">
                    <div>
                      <h4 className="font-bold text-lg">{digest.date}</h4>
                      <p className="text-neutral-500 text-sm">{digest.videoCount} videos recommended</p>
                    </div>
                    <button 
                      onClick={() => {
                        // In a real app, show a modal with the markdown content
                        alert(digest.content);
                      }}
                      className="p-2 hover:bg-neutral-100 rounded-lg transition-colors"
                    >
                      <ExternalLink className="w-5 h-5 text-neutral-400" />
                    </button>
                  </div>
                ))}
                {digests.length === 0 && (
                  <p className="text-neutral-400 text-center py-12">No history yet.</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

function TabButton({ active, onClick, icon, label }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
        active 
          ? "bg-white text-neutral-900 shadow-sm" 
          : "text-neutral-500 hover:text-neutral-700 hover:bg-neutral-200/50"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function VideoCard(props: any) {
  const { video } = props;
  return (
    <motion.div 
      whileHover={{ y: -2 }}
      className="bg-white rounded-2xl p-5 border border-neutral-200 flex gap-5 group"
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4 mb-1">
          <h4 className="font-bold text-lg leading-tight group-hover:text-neutral-700 transition-colors">
            <a href={video.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
              {video.title}
            </a>
          </h4>
          <span className="bg-neutral-100 text-neutral-600 px-2 py-1 rounded-md text-xs font-bold shrink-0">
            {video.score.toFixed(0)} pts
          </span>
        </div>
        <p className="text-neutral-500 text-sm mb-3 line-clamp-2">{video.description}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-400 font-medium">
          <span className="text-neutral-900">@{video.creator}</span>
          <span>{video.viewCount.toLocaleString()} views</span>
          <div className="flex gap-1">
            {video.tags.slice(0, 3).map(tag => (
              <span key={tag} className="bg-neutral-50 px-1.5 py-0.5 rounded border border-neutral-100">#{tag}</span>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function StatItem({ label, value }: { label: string, value: number | string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-neutral-500 text-sm">{label}</span>
      <span className="font-bold">{value}</span>
    </div>
  );
}

function SettingsPage({ preferences, onSave }: { preferences: UserPreference, onSave: (p: UserPreference) => void }) {
  const [localPrefs, setLocalPrefs] = useState(preferences);

  const addTag = (field: keyof UserPreference, value: string) => {
    if (!value.trim()) return;
    const current = localPrefs[field] as string[];
    if (current.includes(value)) return;
    setLocalPrefs({ ...localPrefs, [field]: [...current, value] });
  };

  const removeTag = (field: keyof UserPreference, value: string) => {
    const current = localPrefs[field] as string[];
    setLocalPrefs({ ...localPrefs, [field]: current.filter(t => t !== value) });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Preferences</h2>
        <button
          onClick={() => onSave(localPrefs)}
          className="bg-neutral-900 text-white px-6 py-2 rounded-xl font-bold hover:bg-neutral-800 transition-colors"
        >
          Save Changes
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <TagInput 
            label="Favorite Tags" 
            tags={localPrefs.tags} 
            onAdd={(v) => addTag('tags', v)} 
            onRemove={(v) => removeTag('tags', v)}
            placeholder="e.g. 科技, 音乐"
          />
          <TagInput 
            label="Favorite Creators" 
            tags={localPrefs.creators} 
            onAdd={(v) => addTag('creators', v)} 
            onRemove={(v) => removeTag('creators', v)}
            placeholder="e.g. 老师好我叫何同学"
          />
          <TagInput 
            label="Keywords" 
            tags={localPrefs.keywords} 
            onAdd={(v) => addTag('keywords', v)} 
            onRemove={(v) => removeTag('keywords', v)}
            placeholder="e.g. AI, TypeScript"
          />
        </div>

        <div className="space-y-6">
          <TagInput 
            label="Negative Keywords" 
            tags={localPrefs.negativeKeywords} 
            onAdd={(v) => addTag('negativeKeywords', v)} 
            onRemove={(v) => removeTag('negativeKeywords', v)}
            placeholder="e.g. 标题党, 营销号"
            variant="danger"
          />
          <TagInput 
            label="Excluded Creators" 
            tags={localPrefs.excludedCreators} 
            onAdd={(v) => addTag('excludedCreators', v)} 
            onRemove={(v) => removeTag('excludedCreators', v)}
            placeholder="e.g. 某某某"
            variant="danger"
          />
          
          <div className="bg-white rounded-2xl p-6 border border-neutral-200 space-y-4">
            <h4 className="font-bold">Schedule & Limits</h4>
            <div className="space-y-2">
              <label className="text-sm text-neutral-500 block">Fetch Time (Daily)</label>
              <input 
                type="time" 
                value={localPrefs.fetchTime}
                onChange={(e) => setLocalPrefs({ ...localPrefs, fetchTime: e.target.value })}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm text-neutral-500 block">Max Results per Digest</label>
              <input 
                type="number" 
                value={localPrefs.maxResults}
                onChange={(e) => setLocalPrefs({ ...localPrefs, maxResults: parseInt(e.target.value) || 10 })}
                className="w-full bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2 focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function TagInput({ label, tags, onAdd, onRemove, placeholder, variant = 'default' }: { 
  label: string, 
  tags: string[], 
  onAdd: (v: string) => void, 
  onRemove: (v: string) => void,
  placeholder: string,
  variant?: 'default' | 'danger'
}) {
  const [input, setInput] = useState('');

  return (
    <div className="bg-white rounded-2xl p-6 border border-neutral-200 space-y-4">
      <h4 className="font-bold">{label}</h4>
      <div className="flex flex-wrap gap-2">
        {tags.map(tag => (
          <span 
            key={tag} 
            className={cn(
              "px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1.5",
              variant === 'danger' ? "bg-red-50 text-red-600" : "bg-neutral-100 text-neutral-700"
            )}
          >
            {tag}
            <button onClick={() => onRemove(tag)} className="hover:text-neutral-900">
              <X className="w-3 h-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              onAdd(input);
              setInput('');
            }
          }}
          placeholder={placeholder}
          className="flex-1 bg-neutral-50 border border-neutral-200 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-neutral-900/10"
        />
        <button 
          onClick={() => {
            onAdd(input);
            setInput('');
          }}
          className="p-2 bg-neutral-100 rounded-xl hover:bg-neutral-200 transition-colors"
        >
          <Plus className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}
