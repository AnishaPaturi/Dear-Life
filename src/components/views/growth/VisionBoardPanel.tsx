import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Maximize2, Plus, Trash2, Upload } from 'lucide-react';
import { isSafeImageUrl, uploadPrivateMedia } from '../../../lib/supabase';
import { useAuth } from '../../../store/AuthContext';
import { usePlanner } from '../../../store/PlannerContext';
import { VisionItem, VisionItemType } from '../../../types/planner';
import { compressImageFile } from '../../../utils/image';
import { Modal } from '../../shared/Modal';

const ACCENTS = ['#A62435', '#4E7A61', '#C27B48', '#4A89AA', '#6E5A7E'];

function VisionArtwork({ variant, color }: { variant: number; color: string }) {
  const kind = variant % 4;
  // 0: Misty Dolomite mountains
  if (kind === 0) {
    return (
      <svg viewBox="0 0 280 180" className="h-48 w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="vbMtnSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#DCE7F0" />
            <stop offset="100%" stopColor="#F4F7FA" />
          </linearGradient>
        </defs>
        <rect width="280" height="180" fill="url(#vbMtnSky)" />
        <circle cx="220" cy="46" r="18" fill="#FFF8EA" />
        <polygon points="0,180 68,78 146,180" fill="#90A8BC" />
        <polygon points="82,180 158,64 238,180" fill="#6F8CA3" />
        <polygon points="158,64 176,92 162,90 150,98 142,88" fill="#FFFFFF" opacity="0.85" />
        <polygon points="164,180 232,96 290,180" fill="#4D6A80" />
        <rect y="156" width="280" height="24" fill="#3D566A" opacity="0.22" />
      </svg>
    );
  }
  // 1: Golden sunset over calm horizon
  if (kind === 1) {
    return (
      <svg viewBox="0 0 280 180" className="h-48 w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="vbSunSky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F6D0B1" />
            <stop offset="55%" stopColor="#EE9B7A" />
            <stop offset="100%" stopColor="#C9645B" />
          </linearGradient>
        </defs>
        <rect width="280" height="180" fill="url(#vbSunSky)" />
        <circle cx="140" cy="112" r="34" fill="#FFF2CE" opacity="0.92" />
        <rect y="122" width="280" height="58" fill="#A14E58" opacity="0.82" />
        <rect x="92" y="132" width="96" height="4" rx="2" fill="#FFE8B6" opacity="0.65" />
        <rect x="112" y="144" width="56" height="3" rx="1.5" fill="#FFE8B6" opacity="0.48" />
        <rect x="124" y="156" width="32" height="2.5" rx="1.2" fill="#FFE8B6" opacity="0.35" />
      </svg>
    );
  }
  // 2: Warm sunlit potted botanical plant
  if (kind === 2) {
    return (
      <svg viewBox="0 0 280 180" className="h-48 w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="280" height="180" fill="#EEF3E9" />
        <rect x="166" y="0" width="114" height="180" fill="#FDF8EE" opacity="0.6" />
        <line x1="140" y1="120" x2="140" y2="54" stroke="#4D7856" strokeWidth="3.5" strokeLinecap="round" />
        <ellipse cx="116" cy="76" rx="24" ry="12" fill="#63966C" transform="rotate(-28 116 76)" />
        <ellipse cx="164" cy="72" rx="24" ry="12" fill="#50825B" transform="rotate(26 164 72)" />
        <ellipse cx="140" cy="48" rx="14" ry="22" fill="#77AA7E" />
        <polygon points="108,118 172,118 162,166 118,166" fill="#C47B56" />
        <rect x="102" y="112" width="76" height="10" rx="3" fill="#B26946" />
        <rect y="164" width="280" height="16" fill="#DED6C8" />
      </svg>
    );
  }
  // 3: Starlit quiet cabin night
  return (
    <svg viewBox="0 0 280 180" className="h-48 w-full" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="vbNight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#26294F" />
          <stop offset="100%" stopColor="#464A7A" />
        </linearGradient>
      </defs>
      <rect width="280" height="180" fill="url(#vbNight)" />
      <circle cx="214" cy="44" r="15" fill="#FBEAC2" />
      <circle cx="52" cy="34" r="1.8" fill="#FFF8E1" opacity="0.85" />
      <circle cx="118" cy="28" r="1.5" fill="#FFF8E1" opacity="0.7" />
      <circle cx="162" cy="52" r="2" fill="#FFF8E1" opacity="0.8" />
      <circle cx="88" cy="68" r="1.3" fill="#FFF8E1" opacity="0.6" />
      <path d="M0 144 Q80 118 160 138 T280 128 L280 180 L0 180 Z" fill="#1C1E3A" />
      <rect x="116" y="112" width="44" height="32" fill="#2A2033" />
      <polygon points="108,114 138,88 168,114" fill="#1D1624" />
      <rect x="132" y="122" width="12" height="12" rx="1" fill={color || '#F7C96F'} />
    </svg>
  );
}

export const VisionBoardPanel: React.FC = () => {
  const { user, configured } = useAuth();
  const { state, saveVisionItem, deleteVisionItem, reorderVisionItem } = usePlanner();
  const [editing, setEditing] = useState<Partial<VisionItem> | null>(null);

  const items = [...state.visionItems].sort((a, b) => a.order - b.order);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file, 900, 0.78);
      if (configured && user && navigator.onLine) {
        try {
          const blob = await (await fetch(compressed)).blob();
          const uploaded = await uploadPrivateMedia(user.id, blob, 'vision-board');
          if (uploaded?.signedUrl) {
            setEditing((p) => ({ ...p, type: 'image', content: uploaded.signedUrl }));
            return;
          }
        } catch {
          // Storage bucket migration may not be run yet; fall back safely to compressed data URL
        }
      }
      setEditing((p) => ({ ...p, type: 'image', content: compressed }));
    } catch {
      // ignore
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing?.content?.trim()) return;
    saveVisionItem({
      id: editing.id,
      type: editing.type || 'quote',
      title: editing.title?.trim() || 'Intention',
      content: editing.content.trim(),
      linkedGoalId: editing.linkedGoalId || undefined,
      accentColor: editing.accentColor || '#A62435',
      colSpan: editing.colSpan || 1,
      order: editing.order,
    });
    setEditing(null);
  };

  return (
    <div className="dl-vision-board space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-[#8C767A]">Vision board</p>
          <h2 className="font-display text-3xl font-semibold text-[#2B1B1E]">The life you&apos;re building</h2>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              type: 'quote',
              title: '',
              content: '',
              accentColor: '#A62435',
              colSpan: 1,
            })
          }
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#A62435] px-4 py-2 text-xs font-medium text-white hover:bg-[#8B1C2B]"
        >
          <Plus className="h-3.5 w-3.5" />
          Add card
        </button>
      </div>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {items.map((item, idx) => {
          const linkedGoal = state.goals.find((g) => g.id === item.linkedGoalId);
          return (
            <div
              key={item.id}
              className={`sheet-card anim-card-rise flex flex-col justify-between overflow-hidden bg-white p-3 transition-transform duration-200 hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(43,27,30,0.08)] ${
                item.colSpan === 2 ? 'md:col-span-2' : ''
              }`}
              style={{ animationDelay: `${idx * 65}ms` }}
            >
              {item.type === 'image' && isSafeImageUrl(item.content) ? (
                <div className="overflow-hidden rounded-xl bg-[#F5EFEE]">
                  <img loading="lazy" decoding="async" src={item.content} alt={item.title} className="h-48 w-full object-cover" />
                </div>
              ) : item.type === 'quote' ? (
                <div
                  className="flex min-h-[192px] flex-1 flex-col items-center justify-center rounded-xl p-6 text-center"
                  style={{ backgroundColor: '#FAF6F2' }}
                >
                  <p className="font-display text-2xl font-medium italic leading-snug text-[#2B1B1E]">
                    {item.content}
                  </p>
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl">
                  <VisionArtwork variant={idx} color={item.accentColor} />
                </div>
              )}

              <div className="flex items-center justify-between gap-2 px-1 pt-3 pb-0.5">
                <div className="min-w-0">
                  <p className="truncate font-display text-sm font-medium text-[#2B1B1E]">
                    {item.type === 'quote' ? item.title : item.content}
                  </p>
                  {linkedGoal && (
                    <p className="truncate text-[10px] text-[#8C767A]">{linkedGoal.title}</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => reorderVisionItem(item.id, 'up')}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#6C565A] hover:bg-[#F5EFEE]"
                    aria-label="Move earlier"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => reorderVisionItem(item.id, 'down')}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#6C565A] hover:bg-[#F5EFEE]"
                    aria-label="Move later"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => saveVisionItem({ ...item, colSpan: item.colSpan === 2 ? 1 : 2 })}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#6C565A] hover:bg-[#F5EFEE]"
                    aria-label="Resize card"
                    title="Toggle wide / standard width"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteVisionItem(item.id)}
                    className="flex h-7 w-7 items-center justify-center rounded text-[#6C565A] hover:bg-[#FDF4F5] hover:text-[#A62435]"
                    aria-label="Remove vision item"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title="Add to vision board">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Card type</label>
              <select
                value={editing?.type ?? 'quote'}
                onChange={(e) => setEditing((p) => ({ ...p, type: e.target.value as VisionItemType }))}
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-sm"
              >
                <option value="quote">Quote</option>
                <option value="aspiration">Aspiration</option>
                <option value="text">Text note</option>
                <option value="image">Image</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs text-[#6C565A]">Link to goal</label>
              <select
                value={editing?.linkedGoalId ?? ''}
                onChange={(e) => setEditing((p) => ({ ...p, linkedGoalId: e.target.value }))}
                className="w-full rounded-lg border border-[#E3D5D7] bg-white px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {state.goals.filter((g) => !g.archived).map((g) => (
                  <option key={g.id} value={g.id}>{g.title}</option>
                ))}
              </select>
            </div>
          </div>

          <input
            type="text"
            value={editing?.title ?? ''}
            onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
            placeholder="Heading or label"
            className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
          />

          {editing?.type === 'image' ? (
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#DFCFD1] bg-[#FBF8F7] py-6 text-xs font-medium text-[#6C565A] hover:border-[#A62435]">
                <Upload className="h-4 w-4" />
                Upload &amp; optimize image
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
              {editing.content && isSafeImageUrl(editing.content) && (
                <img loading="lazy" decoding="async" src={editing.content} alt="Preview" className="h-36 w-full rounded-lg object-cover" />
              )}
            </div>
          ) : (
            <textarea
              value={editing?.content ?? ''}
              onChange={(e) => setEditing((p) => ({ ...p, content: e.target.value }))}
              rows={3}
              placeholder="Write your quote, vision, or aspiration..."
              className="w-full rounded-lg border border-[#E3D5D7] px-3 py-2 text-sm"
              required
            />
          )}

          <div className="flex items-center justify-between">
            <div className="flex gap-1.5">
              {ACCENTS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setEditing((p) => ({ ...p, accentColor: hex }))}
                  className={`h-6 w-6 rounded-full border-2 ${editing?.accentColor === hex ? 'border-[#2B1B1E]' : 'border-transparent'}`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs text-[#6C565A]">
              <input
                type="checkbox"
                checked={editing?.colSpan === 2}
                onChange={(e) => setEditing((p) => ({ ...p, colSpan: e.target.checked ? 2 : 1 }))}
                className="accent-[#A62435]"
              />
              Wide card
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-[#E3D5D7] px-4 py-2 text-sm text-[#6C565A]">
              Cancel
            </button>
            <button type="submit" className="rounded-lg bg-[#A62435] px-4 py-2 text-sm font-medium text-white hover:bg-[#8B1C2B]">
              Save card
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
