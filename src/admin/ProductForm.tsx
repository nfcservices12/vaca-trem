import { useEffect, useState } from 'react';
import { LuArrowLeft } from 'react-icons/lu';
import { useToast } from '../components/overlay';
import { Button, Card, ErrorState, Field, Input, PageLoader, Select, Textarea, Toggle } from '../components/ui';
import { errorMessage } from '../lib/errors';
import { money, UNIT_OPTIONS } from '../lib/format';
import { Link, navigate } from '../lib/router';
import { parseMoney, validateProduct, type FormErrors, type ProductFormValues } from '../lib/validation';
import { createProduct, deleteImage, listCategories, listProducts, updateProduct, type ProductInput } from '../services/admin';
import type { Unit } from '../types';
import { ImageUpload } from './ImageUpload';
import { useAsync } from './useAsync';

const toText = (n: number | null | undefined) => (n == null ? '' : n.toFixed(2).replace('.', ','));

export function ProductForm({ id }: { id: string | null }) {
  const { data, loading, error, reload } = useAsync(() => Promise.all([listCategories(), id ? listProducts() : Promise.resolve([])]), [id]);
  const toast = useToast();
  const [v, setV] = useState<ProductFormValues>({ name: '', category_id: '', description: '', price: '', promo_price: '', unit: 'kg' });
  const [flags, setFlags] = useState({ available: true, featured: false, is_demo: false });
  const [image, setImage] = useState<string | null>(null);
  const [originalImage, setOriginalImage] = useState<string | null>(null);
  const [sortOrder, setSortOrder] = useState(0);
  const [errors, setErrors] = useState<FormErrors<ProductFormValues>>({});
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!data) return;
    const [cats, prods] = data;
    if (!id) {
      setV((x) => ({ ...x, category_id: x.category_id || cats[0]?.id || '' }));
      return;
    }
    const p = prods.find((x) => x.id === id);
    if (!p) return setNotFound(true);
    setV({ name: p.name, category_id: p.category_id ?? '', description: p.description ?? '', price: toText(p.price), promo_price: toText(p.promo_price), unit: p.unit });
    setFlags({ available: p.available, featured: p.featured, is_demo: p.is_demo });
    setImage(p.image_url);
    setOriginalImage(p.image_url);
    setSortOrder(p.sort_order);
  }, [data, id]);

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={() => reload()} />;
  if (notFound) return <ErrorState message="Produto não encontrado." />;
  const categories = data?.[0] ?? [];

  const set = (k: keyof ProductFormValues, val: string) => {
    setV((x) => ({ ...x, [k]: val }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validateProduct(v);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    const payload: ProductInput = {
      name: v.name.trim(),
      category_id: v.category_id || null,
      description: v.description.trim() || null,
      price: parseMoney(v.price)!,
      promo_price: v.promo_price.trim() ? parseMoney(v.promo_price) : null,
      unit: v.unit as Unit,
      image_url: image,
      sort_order: sortOrder,
      ...flags,
    };
    try {
      if (id) await updateProduct(id, payload);
      else await createProduct(payload);
      if (originalImage && originalImage !== image) deleteImage(originalImage);
      toast(id ? 'Produto salvo' : 'Produto cadastrado');
      navigate('/admin/produtos');
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const price = parseMoney(v.price);
  const promo = parseMoney(v.promo_price);

  return (
    <form onSubmit={save} noValidate>
      <Link to="/admin/produtos" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ash hover:text-ink">
        <LuArrowLeft className="size-4" /> Produtos
      </Link>
      <h1 className="mb-5 font-display text-[34px] font-bold leading-none lg:text-[42px]">{id ? 'Editar produto' : 'Novo produto'}</h1>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <Card className="flex flex-col gap-4 p-5">
            <Field label="Nome" htmlFor="name" error={errors.name}>
              <Input id="name" value={v.name} onChange={(e) => set('name', e.target.value)} maxLength={80} invalid={!!errors.name} placeholder="Ex.: Picanha maturada" />
            </Field>
            <Field label="Categoria" htmlFor="cat" hint={categories.length === 0 ? <Link to="/admin/categorias" className="font-semibold text-blood">Crie uma categoria primeiro</Link> : undefined}>
              <Select id="cat" value={v.category_id} onChange={(e) => set('category_id', e.target.value)}>
                <option value="">Sem categoria</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.active ? '' : ' (oculta)'}</option>)}
              </Select>
            </Field>
            <Field label="Descrição" htmlFor="desc" error={errors.description} hint="Opcional. Corte, origem, sugestão de preparo.">
              <Textarea id="desc" value={v.description} onChange={(e) => set('description', e.target.value)} maxLength={500} />
            </Field>
          </Card>

          <Card className="flex flex-col gap-4 p-5">
            <h2 className="font-display text-xl font-bold">Preço e venda</h2>
            <Field label="Vendido por" htmlFor="unit">
              <Select id="unit" value={v.unit} onChange={(e) => set('unit', e.target.value)}>
                {UNIT_OPTIONS.map((u) => <option key={u.value} value={u.value}>{u.label}</option>)}
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={`Preço (R$/${v.unit === 'peca' ? 'peça' : v.unit})`} htmlFor="price" error={errors.price}>
                <Input id="price" inputMode="decimal" value={v.price} onChange={(e) => set('price', e.target.value)} invalid={!!errors.price} placeholder="0,00" />
              </Field>
              <Field label="Preço promocional" htmlFor="promo" error={errors.promo_price} hint="Vazio = sem promoção">
                <Input id="promo" inputMode="decimal" value={v.promo_price} onChange={(e) => set('promo_price', e.target.value)} invalid={!!errors.promo_price} placeholder="—" />
              </Field>
            </div>
            {price != null && promo != null && promo < price && (
              <p className="rounded-xl bg-blood/10 p-3 text-[13px] font-semibold text-blood">
                Promoção: de {money(price)} por {money(promo)} ({Math.round((1 - promo / price) * 100)}% off). Aparece em “Ofertas” e na página inicial.
              </p>
            )}
            {v.unit === 'kg' && <p className="text-[13px] text-ash">O cliente escolhe o peso aproximado; o site avisa que o valor final depende da pesagem.</p>}
          </Card>
        </div>

        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <p className="mb-2 text-sm font-semibold">Foto</p>
            <ImageUpload value={image} onChange={setImage} folder="produtos" />
          </Card>
          <Card className="flex flex-col gap-3 p-5">
            <Toggle checked={flags.available} onChange={(x) => setFlags((f) => ({ ...f, available: x }))} label="Disponível" description="Desligado: aparece como indisponível e não pode ser pedido." />
            <Toggle checked={flags.featured} onChange={(x) => setFlags((f) => ({ ...f, featured: x }))} label="Destaque" description="Mostra na página inicial." />
            <Toggle checked={flags.is_demo} onChange={(x) => setFlags((f) => ({ ...f, is_demo: x }))} label="Produto de exemplo" description="Mostra o selo “Exemplo”. Desligue quando os dados forem reais." />
          </Card>
        </div>
      </div>

      <div className="h-16 lg:hidden" />
      <div className="safe-bottom fixed inset-x-0 bottom-[62px] z-30 border-t border-ink/10 bg-cream/95 px-4 pt-3 backdrop-blur-md lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto flex max-w-5xl gap-2">
          <Button type="button" variant="outline" className="flex-1 lg:flex-none" onClick={() => navigate('/admin/produtos')} disabled={saving}>Cancelar</Button>
          <Button type="submit" className="flex-1 lg:flex-none" loading={saving}>{id ? 'Salvar alterações' : 'Cadastrar produto'}</Button>
        </div>
      </div>
    </form>
  );
}
