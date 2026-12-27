import { useState } from 'react';
import { Package } from 'lucide-react';
import ProductDetailsModal from '../ProductDetailsModal';
import { optimizeImageUrl } from '../../optimizeImage';

const AllProductListItem = ({ product }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const stockCount = product.stock;

  return (
    <>
      <div
        onClick={() => setIsModalOpen(true)}
        role="button"
        tabIndex={0}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setIsModalOpen(true);
          }
        }}
        className="bg-(--color-base-100) border border-(--color-border-light) rounded-2xl p-3.5 shadow-sm flex items-center justify-between gap-4 hover:border-(--color-primary)/50 transition-all group cursor-pointer"
      >
        <div className="flex items-center gap-3.5 min-w-0 flex-1">
          <div className="w-14 h-14 bg-(--color-base-300)/50 rounded-xl overflow-hidden shrink-0 relative flex items-center justify-center">
            {product.image || product.img ? (
              <img
                src={optimizeImageUrl(product.image || product.img, 160)}
                alt={product.name}
                loading="lazy"
                decoding="async"
                width="56"
                height="56"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-(--color-base-300)/40 text-(--color-text-muted)">
                <Package size={22} className="opacity-60" />
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="font-medium text-sm md:text-base text-(--color-base-content) leading-snug truncate">
                {product.name}
              </h3>

              {stockCount !== undefined &&
                stockCount !== null &&
                stockCount !== '' && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold text-white shrink-0 ${
                      Number(stockCount) < 3
                        ? 'bg-(--color-error) animate-pulse'
                        : 'bg-(--color-primary)'
                    }`}
                  >
                    Stock: {stockCount}
                  </span>
                )}
            </div>

            {product.note && (
              <p className="text-xs text-(--color-text-muted) italic truncate mt-0.5 max-w-2xs">
                &quot;{product.note}&quot;
              </p>
            )}

            <p className="text-xs md:text-sm text-(--color-text-muted) mt-0.5 font-normal">
              Buy:{' '}
              <span className="font-medium text-(--color-base-content)">
                ৳{product.buyPrice}
              </span>
            </p>
          </div>
        </div>

        <div className="text-right shrink-0">
          <span className="text-xs text-(--color-text-muted) block font-normal">
            Sell Range
          </span>
          <span className="font-medium text-xs md:text-sm text-(--color-primary)">
            ৳{product.minSellPrice} - ৳{product.maxSellPrice}
          </span>
        </div>
      </div>
      <ProductDetailsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        product={product}
      />
    </>
  );
};

export default AllProductListItem;
