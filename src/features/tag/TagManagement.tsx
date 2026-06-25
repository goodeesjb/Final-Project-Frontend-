import { useEffect, useState } from 'react';
import { Pencil, Trash2, Check, X } from 'lucide-react';
import { getAllTags, createTag, updateTag, deleteTag } from './tagApi';
import type { Tag } from './tagTypes';

export default function TagManagement() {
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [newName, setNewName] = useState('');
  const [editId, setEditId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const data = await getAllTags();
      setTags(data);
    } catch (e: any) {
      setError(e.message ?? '태그 조회 실패');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate() {
    if (!newName.trim()) return;
    try {
      await createTag({ tagName: newName.trim() });
      setNewName('');
      load();
    } catch (e: any) {
      alert(e.message);
    }
  }

  async function handleUpdate(id: number) {
    if (!editName.trim()) return;
    try {
      await updateTag(id, { tagName: editName.trim() });
      setEditId(null);
      load();
    } catch (e: any) {
      alert(e.message);
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('태그를 삭제하시겠습니까?')) return;
    try {
      await deleteTag(id);
      load();
    } catch (e: any) {
      alert(e.message);
    }
  }

  return (
    <div>
      <h2 className="text-lg font-bold text-slate-800 mb-4">태그 관리</h2>

      <div className="mb-5 flex gap-2 items-center">
        <input
          className="border border-slate-300 rounded-lg px-3 py-2 text-sm flex-1 max-w-xs"
          placeholder="새 태그 이름"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCreate()}
        />
        <button onClick={handleCreate} className="px-4 py-2 bg-sky-600 text-white text-sm rounded-lg hover:bg-sky-700">추가</button>
      </div>

      {loading && <p className="text-slate-400 text-sm mb-3">로딩 중...</p>}
      {error && <p className="text-red-500 text-sm mb-3">{error}</p>}

      <div className="flex flex-wrap gap-2">
        {tags.map(t => (
          <div key={t.tagId} className="flex items-center gap-1 bg-sky-50 border border-sky-200 rounded-full px-3 py-1">
            {editId === t.tagId ? (
              <>
                <input
                  className="text-sm border-b border-sky-400 bg-transparent outline-none w-24"
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') handleUpdate(t.tagId); }}
                  autoFocus
                />
                <button onClick={() => handleUpdate(t.tagId)} className="p-0.5 text-sky-600 hover:bg-sky-100 rounded" title="저장"><Check className="w-3 h-3" /></button>
                <button onClick={() => setEditId(null)} className="p-0.5 text-slate-400 hover:bg-slate-100 rounded" title="취소"><X className="w-3 h-3" /></button>
              </>
            ) : (
              <>
                <span className="text-sm text-sky-700 font-medium">{t.tagName}</span>
                <button onClick={() => { setEditId(t.tagId); setEditName(t.tagName); }} className="p-0.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded ml-1" title="수정"><Pencil className="w-3 h-3" /></button>
                <button onClick={() => handleDelete(t.tagId)} className="p-0.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded" title="삭제"><Trash2 className="w-3 h-3" /></button>
              </>
            )}
          </div>
        ))}
        {!loading && tags.length === 0 && (
          <p className="text-slate-400 text-sm">등록된 태그가 없습니다.</p>
        )}
      </div>
    </div>
  );
}
