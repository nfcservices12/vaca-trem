import { useState } from 'react';
import { LuArrowDown, LuArrowUp, LuPencil, LuPlus, LuTrash2 } from 'react-icons/lu';
import { ConfirmDialog, Modal, useToast } from '../components/overlay';
import { Badge, Button, cx, EmptyState, ErrorState, Field, Input, PageLoader, Toggle } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { slugify } from '../lib/format';
import { createCategory, deleteCategory, listCategories, listProducts, updateCategory } from '../services/admin';
import type { Category } from '../types';
import { PageHeader } from './Layout';
import { useAsync } from './useAsync';

export function Categories() {
  const { data, setData, loading, error, reload } = useAsync(() => Promise.all([listCategories(), listProducts()]), []);
  const toast = useToast();
  const [editing, setEditing] = useState<Partial<Category> | null>(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Category | null>(null);
  const [moving, setMoving] = useState(false);

  if (loading) return <PageLoader />;
  if (error || !data) return <ErrorState message={error ?? 'Erro'} onRetry={() => reload()} />;
  const [cats, products] = data;
  const countOf = (id: string) => products.filter((p) => p.category_id === id).length;

  const save = async () => {
    if (!editing) return;
    const name = (editing.name ?? '').trim();
    if (name.length < 2) return toast('Nome muito curto.', 'error');
    setSaving(true);
    try {
      if (editing.id) {
        const updated = await updateCategory(editing.id, { name, description: editing.description?.trim() || null, active: editing.active ?? true });
        setData([cats.map((c) => (c.id === updated.id ? updated : c)), products]);
      } else {
        const created = await createCategory({
          name,
          slug: slugify(name) || `categoria-${Date.now()}`,
          description: editing.description?.trim() || null,
          active: editing.active ?? true,
          sort_order: (cats.at(-1)?.sort_order ?? 0) + 1,
        });
        setData([[...cats, created], products]);
      }
      toast('Categoria salva');
      setEditing(null);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  const move = async (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= cats.length) return;
    const next = [...cats];
    [next[i], next[j]] = [next[j], next[i]];
    const renumbered = next.map((c, k) => ({ ...c, sort_order: k + 1 }));
    setData([renumbered, products]);
    setMoving(true);
    try {
      await Promise.all(
        renumbered.filter((c, k) => c.sort_order !== cats.find((x) => x.id === c.id)?.sort_order || k === i || k === j).map((c) => updateCategory(c.id, { sort_order: c.sort_order })),
      );
    } catch (e) {
      toast(errorMessage(e), 'error');
      reload(true);
    } finally {
      setMoving(false);
    }
  };

  const doDelete = async () => {
    if (!toDelete) return;
    setSaving(true);
    try {
      await deleteCategory(toDelete.id);
      setData([cats.filter((c) => c.id !== toDelete.id), products.map((p) => (p.category_id === toDelete.id ? { ...p, category_id: null } : p))]);
      toast('Categoria excluída');
      setToDelete(null);
    } catch (e) {
      toast(errorMessage(e), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader title="Categorias" subtitle="Use as setas para mudar a ordem no site." actions={<Button icon={<LuPlus className="size-4" />} onClick={() => setEditing({ name: '', description: '', active: true })}>Nova categoria</Button>} />
      <p className="mb-3 text-[13px] text-ash">“Ofertas” aparece sozinha no site, reunindo os produtos com preço promocional.</p>

      {cats.length === 0 ? (
        <EmptyState title="Nenhuma categoria" />
      ) : (
        <ul className="flex flex-col gap-2">
          {cats.map((c, i) => (
            <li key={c.id} className={cx('flex items-center gap-2 rounded-2xl bg-paper p-3 shadow-[var(--shadow-card)] ring-1 ring-ink/5', !c.active && 'opacity-70')}>
              <div className="flex flex-col">
                <button onClick={() => move(i, -1)} disabled={i === 0 || moving} className="rounded-lg p-1.5 text-ash hover:bg-ink/5 disabled:opacity-25" aria-label="Subir"><LuArrowUp className="size-4" /></button>
                <button onClick={() => move(i, 1)} disabled={i === cats.length - 1 || moving} className="rounded-lg p-1.5 text-ash hover:bg-ink/5 disabled:opacity-25" aria-label="Descer"><LuArrowDown className="size-4" /></button>
              </div>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 font-bold">{c.name} {!c.active && <Badge tone="off">Oculta</Badge>}</p>
                <p className="truncate text-[13px] text-ash">{countOf(c.id)} produtos{c.description ? ` · ${c.description}` : ''}</p>
              </div>
              <button onClick={() => setEditing(c)} className="flex size-9 items-center justify-center rounded-full ring-1 ring-inset ring-ink/15" aria-label={`Editar ${c.name}`}><LuPencil className="size-4" /></button>
              <button onClick={() => setToDelete(c)} className="flex size-9 items-center justify-center rounded-full text-blood ring-1 ring-inset ring-blood/25" aria-label={`Excluir ${c.name}`}><LuTrash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing?.id ? 'Editar categoria' : 'Nova categoria'}
        footer={
          <>
            <Button variant="outline" className="flex-1" onClick={() => setEditing(null)}>Cancelar</Button>
            <Button className="flex-1" loading={saving} onClick={save}>Salvar</Button>
          </>
        }
      >
        {editing && (
          <div className="flex flex-col gap-4 pb-2">
            <Field label="Nome" htmlFor="cname"><Input id="cname" value={editing.name ?? ''} maxLength={60} onChange={(e) => setEditing({ ...editing, name: e.target.value })} autoFocus /></Field>
            <Field label="Descrição curta" htmlFor="cdesc" hint="Opcional"><Input id="cdesc" value={editing.description ?? ''} maxLength={200} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></Field>
            <Toggle checked={editing.active ?? true} onChange={(v) => setEditing({ ...editing, active: v })} label="Visível no site" description="Desligada, a categoria e os produtos dela somem do site." />
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        title="Excluir categoria?"
        message={toDelete && countOf(toDelete.id) > 0 ? `${countOf(toDelete.id)} produtos ficarão sem categoria (continuam no site, em “Todos”).` : 'A categoria será removida.'}
        confirmLabel="Excluir"
        danger
        loading={saving}
        onClose={() => setToDelete(null)}
        onConfirm={doDelete}
      />
    </div>
  );
}
