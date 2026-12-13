'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import CampusMap from './CampusMap';
import LandmarkEditor from './LandmarkEditor';
import ImageAttacher from './ImageAttacher';
import { useToast } from './Feedback';
import { IconPlus, IconMap, IconX } from './icons';

/**
 * 校园地图区块：所有人可看，登录后任何人可加地标、换底图。
 * 地标数据以 props 为初始值，改动后本地更新 + router.refresh() 保持与服务端一致。
 */
export default function CampusMapBlock({ landmarks: initial = [], mapImage: initialMap, editable = false }) {
  const router = useRouter();
  const toast = useToast();
  const [landmarks, setLandmarks] = useState(initial);
  const [mapImage, setMapImage] = useState(initialMap);
  const [picking, setPicking] = useState(false);
  const [editor, setEditor] = useState({ open: false, landmark: null, pos: null });
  const [mapOpen, setMapOpen] = useState(false);
  const [mapPick, setMapPick] = useState([]);
  const [mapBusy, setMapBusy] = useState(false);
  const [mapKey, setMapKey] = useState(0);

  function upsert(l) {
    setLandmarks((list) => {
      const i = list.findIndex((x) => x.id === l.id);
      if (i === -1) return [...list, l].sort((a, b) => (a.ord - b.ord) || (a.id - b.id));
      const next = [...list];
      next[i] = l;
      return next.sort((a, b) => (a.ord - b.ord) || (a.id - b.id));
    });
  }

  function startAdd() {
    setPicking(true);
    toast('在地图上点一下，地标就放在那里');
  }

  async function saveMapImage() {
    if (!mapPick.length) {
      toast('先选一张图片');
      return;
    }
    setMapBusy(true);
    try {
      const res = await fetch('/api/campus/landmarks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mapImage: mapPick[0] }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        toast(data?.error || '换底图失败');
        return;
      }
      setMapImage(mapPick[0]);
      setMapPick([]);
      setMapKey((k) => k + 1);
      setMapOpen(false);
      toast('底图已更新');
      router.refresh();
    } finally {
      setMapBusy(false);
    }
  }

  return (
    <>
      {editable && (
        <div className="cmap-tools">
          <button type="button" className={`btn btn-sm${picking ? ' btn-primary' : ' btn-primary'}`} onClick={picking ? () => setPicking(false) : startAdd}>
            <IconPlus width={15} height={15} /> {picking ? '取消选点' : '添加地标'}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setMapOpen(true)}>
            <IconMap width={15} height={15} /> 换底图
          </button>
          <span className="small muted cmap-tools-tip">登录的同学都能维护，改动立刻生效</span>
        </div>
      )}

      {picking && (
        <div className="cmap-picking-bar">
          <IconMap width={15} height={15} />
          <span>点击地图上的位置，再填写名称和介绍</span>
          <button type="button" className="cmap-picking-cancel" onClick={() => setPicking(false)}>取消</button>
        </div>
      )}

      <CampusMap
        landmarks={landmarks}
        mapImage={mapImage}
        editable={editable}
        picking={picking}
        onEdit={(l) => setEditor({ open: true, landmark: l, pos: null })}
        onPick={(pos) => {
          setPicking(false);
          setEditor({ open: true, landmark: null, pos });
        }}
      />

      <LandmarkEditor
        open={editor.open}
        landmark={editor.landmark}
        defaultPos={editor.pos}
        onClose={() => setEditor({ open: false, landmark: null, pos: null })}
        onSaved={(l) => {
          if (l) upsert(l);
          setEditor({ open: false, landmark: null, pos: null });
          router.refresh();
        }}
        onDeleted={(id) => {
          setLandmarks((list) => list.filter((x) => x.id !== id));
          setEditor({ open: false, landmark: null, pos: null });
          router.refresh();
        }}
      />

      {mapOpen && (
        <div className="m3-sheet-backdrop" role="dialog" aria-modal="true" onClick={() => setMapOpen(false)}>
          <div className="m3-sheet lmk-sheet" onClick={(e) => e.stopPropagation()}>
            <div className="m3-sheet-handle" aria-hidden="true" />
            <div className="lmk-sheet-head">
              <span className="cmap-detail-icon"><IconMap width={20} height={20} /></span>
              <h3 className="m3-sheet-title">更换地图底图</h3>
              <button type="button" className="icon-btn" onClick={() => setMapOpen(false)} aria-label="关闭">
                <IconX width={16} height={16} />
              </button>
            </div>
            <div className="field">
              <span className="label">当前底图</span>
              <img className="map-bg-preview" src={mapImage} alt="当前底图" />
            </div>
            <div className="field">
              <span className="label">选一张新图（建议横向，操场/航拍图都行）</span>
              <ImageAttacher key={mapKey} max={1} onChange={setMapPick} disabled={mapBusy} />
            </div>
            <p className="small muted">地标是按百分比定位的，换图后位置可能需要微调。</p>
            <div className="lmk-sheet-actions">
              <button type="button" className="btn btn-primary" onClick={saveMapImage} disabled={mapBusy || !mapPick.length}>
                {mapBusy ? '保存中…' : '用这张做底图'}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setMapOpen(false)}>取消</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
