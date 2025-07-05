// 图片优化配置
export const imageConfig = {
  // 预加载关键图片
  preloadImages: [
    '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp',
    '/attached_assets/923b719898b8d523cfb277aff5f4c231c9ced199a27ef-R4nxPn_1751595121286.png',
    '/attached_assets/c2a813eea080fb823740305bf146feff95bc6b4289f58-TyjENT_1751595110106.png'
  ],
  
  // 图片映射表 - 将PNG映射到WebP（如果存在）
  imageMap: {
    // 财神爷图片已经是WebP
    'fortune-god': '/attached_assets/2b5d24bac2598a6ec13c93d24d444c7d6f8cfd89a74a7-4H5NkW_fw658webp_1751595110105.webp',
    // 红包已经是WebP  
    'red-envelope': '/attached_assets/6529274c16c79e04f07ad17df7946a4fe150d54f13b59-lk6GCU_fw658webp_1751595110106.webp',
    // 福袋已经是WebP
    'fortune-bag': '/attached_assets/884c1206831d654a9307c911d8f01ff512fb0315a2b4f-md1SEY_fw658webp_1751595144085.webp',
    // 红包书已经是WebP
    'red-book': '/attached_assets/7f7a71538bc2ed5a8909539b02908b927f623bb7397b8-XmKD2Q_fw658webp_1751595110105.webp'
  }
};

// 预加载图片函数
export function preloadImages() {
  imageConfig.preloadImages.forEach(src => {
    const img = new Image();
    img.src = src;
  });
}

// 懒加载配置
export function setupLazyLoading() {
  if ('IntersectionObserver' in window) {
    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target as HTMLImageElement;
          const src = img.dataset.src;
          if (src) {
            img.src = src;
            img.classList.add('loaded');
            observer.unobserve(img);
          }
        }
      });
    });

    document.querySelectorAll('img[data-src]').forEach(img => {
      imageObserver.observe(img);
    });
  }
}

// 图片加载优化
export function optimizeImageLoading(imageSrc: string): string {
  // 如果是大图片PNG，尝试使用WebP版本
  if (imageSrc.endsWith('.png') && !imageSrc.includes('_optimized')) {
    const webpVersion = imageSrc.replace('.png', '.webp');
    // 检查WebP是否存在（实际项目中应该有映射表）
    return webpVersion;
  }
  return imageSrc;
}

// 添加图片加载监听
export function addImageLoadListener(img: HTMLImageElement, onLoad?: () => void, onError?: () => void) {
  img.addEventListener('load', () => {
    console.log('Image loaded successfully:', img.src);
    onLoad?.();
  });
  
  img.addEventListener('error', () => {
    console.error('Image failed to load:', img.src);
    // 如果WebP失败，回退到PNG
    if (img.src.endsWith('.webp')) {
      img.src = img.src.replace('.webp', '.png');
    }
    onError?.();
  });
}