import { useState } from 'react';
import { LuBeef, LuDrumstick, LuFlame, LuHam, LuPackage, LuSandwich, LuUtensils } from 'react-icons/lu';
import { safeUrl } from '../lib/format';
import type { Product } from '../types';
import { cx } from './ui';

// Sem foto: fundo neutro com o ícone da categoria (deixa claro que não é foto do produto).
const ICON: Record<string, typeof LuBeef> = {
  bovinas: LuBeef,
  suinas: LuHam,
  frangos: LuDrumstick,
  espetos: LuFlame,
  linguicas: LuUtensils,
  miudos: LuBeef,
  embutidos: LuSandwich,
  hamburgueres: LuSandwich,
  kits: LuPackage,
  temperados: LuFlame,
};

export function ProductImage({ product, categorySlug, className, sizes = 'small' }: { product: Pick<Product, 'image_url' | 'name'>; categorySlug?: string; className?: string; sizes?: 'thumb' | 'small' | 'large' }) {
  const [failed, setFailed] = useState(false);
  if (safeUrl(product.image_url) && !failed) {
    return <img src={safeUrl(product.image_url)} alt={product.name} loading="lazy" decoding="async" onError={() => setFailed(true)} className={cx('h-full w-full object-cover', className)} />;
  }
  const Icon = (categorySlug && ICON[categorySlug]) || LuBeef;
  return (
    <div className={cx('flex h-full w-full flex-col items-center justify-center gap-2 bg-[radial-gradient(circle_at_50%_40%,#2a2a2a_0%,#141414_70%)] text-tag/70', className)} role="img" aria-label={`${product.name}, sem foto`}>
      <Icon className={sizes === 'large' ? 'size-20 stroke-[1]' : sizes === 'thumb' ? 'size-7 stroke-[1.25]' : 'size-12 stroke-[1]'} />
      {sizes === 'large' && <span className="text-[13px] text-white/50">Foto ainda não cadastrada</span>}
    </div>
  );
}
