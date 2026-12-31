import productPreview from "../../assets/product-preview.png";

export function ProductVideoSection() {
  return (
    <section
      aria-label="Product preview"
      className="relative z-10 mx-auto max-w-container px-5 pb-20 sm:px-gutter lg:pb-28"
    >
      <div className="mx-auto max-w-[1040px] overflow-hidden rounded-xl border border-default bg-surface shadow-card">
        <img
          src={productPreview}
          alt="Briefberry workspace onboarding preview"
          className="block h-auto w-full"
          loading="lazy"
        />
      </div>
    </section>
  );
}

export default ProductVideoSection;
