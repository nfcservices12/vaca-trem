import { useState } from 'react';
import { LuBeef, LuDrumstick, LuFlame, LuHam, LuPackage, LuSandwich, LuUtensils } from 'react-icons/lu';
import type { Product } from '../types';
import { cx } from './ui';

// Quando o produto ainda não tem foto, mostra uma ilustração da categoria (não finge ser foto real).
const BY_SLUG: Record<string, { icon: typeof LuBeef; bg: string }> = {
  bovinas: { icon: LuBeef, bg: 'from-[#5a1a14] to-[#2a1410]' },
  suinas: { icon: LuHam, bg: 'from-[#6b3a2e] to-[#2e1a15]' },
  frangos: { icon: LuDrumstick, bg: 'from-[#7a5a2e] to-[#33241a]' },
  espetos: { icon: LuFlame, bg: 'from-[#4a2a1c] to-[#1d1613]' },
  linguicas: { icon: LuUtensils, bg: 'from-[#6a2a1e] to-[#2a1612]' },
  hamburgueres: { icon: LuSandwich, bg: 'from-[#4f3424] to-[#211813]' },
  kits: { icon: LuPackage, bg: 'from-[#3a2e27] to-[#1d1613]' },
  temperados: { icon: LuFlame, bg: 'from-[#3f5a3a] to-[#1d2a1b]' },
};

export function ProductImage({ product, categorySlug, className, sizes = 'small' }: { product: Pick<Product, 'image_url' | 'name'>; categorySlug?: string; className?: string; sizes?: 'thumb' | 'small' | 'large' }) {
  const [failed, setFailed] = useState(false);
  if (product.image_url && !failed) {
    return (
      <img
        src={product.image_url}
        alt={product.name}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={cx('h-full w-full object-cover', className)}
      />
    );
  }
  const look = (categorySlug && BY_SLUG[categorySlug]) || { icon: LuBeef, bg: 'from-[#3a2e27] to-[#1d1613]' };
  const Icon = look.icon;
  return (
    <div className={cx('grain relative flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br text-bone/80', look.bg, className)} role="img" aria-label={`${product.name} (sem foto)`}>
      <Icon className={sizes === 'large' ? 'size-16 stroke-[1.25]' : sizes === 'thumb' ? 'size-7 stroke-[1.5]' : 'size-10 stroke-[1.25]'} />
      {sizes !== 'thumb' && <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-bone/50">Foto em breve</span>}
    </div>
  );
}
