import React from 'react';
import './dtf-home.css';
import './original-home/original-home.css';
import RackSection from './rack/RackSection.jsx';
import Studio from './studio/Studio.jsx';
import DtfTools from './gang/DtfTools.jsx';
import TransferFilm from './original-home/TransferFilm';
import HomeShop from './original-home/HomeShop';
import {dtfFirstTr} from './original-home/dtf-first';
import service0 from './original-home/images/gang-sheet-builder.webp?inline';
import service1 from './original-home/images/dtf-meter-print.webp?inline';
import service2 from './original-home/images/ready-dtf-transfers.webp?inline';
import service3 from './original-home/images/wholesale-dtf.webp?inline';
const serviceImages = {"gang-sheet-builder":service0,"dtf-meter-print":service1,"ready-dtf-transfers":service2,"wholesale-dtf":service3};
const copy = {...dtfFirstTr, gangSheetBuilder:'Gang Sheet Builder', transferOnly:'DTF siparişleri yalnızca transfer filmi içerir.', homeCollection:'Koleksiyonu keşfet', faq:'Sıkça Sorulan Sorular', howToApply:'Nasıl uygulanır?', dtfFaq2Body:'Bu önizlemede PNG, WebP ve JPG desteklenir. PDF ve SVG henüz desteklenmez. Şeffaf tasarım önerilir; düşük çözünürlük seçilen fiziksel ölçüde kontrol edilir.', dtfOrder:'Tasarım aracını aç'};
const t = key => copy[key] ?? key;
const targets={'/gang-sheet-builder':'#dtf-gang','/dtf/upload':'#dtf-meter','/dtf/ready-transfers':'#ready-transfers','/dtf/wholesale':'#wholesale','/textiles':'#collection'};
function Link({href,children,...props}){return <a href={targets[href] || '#dtf-services'} {...props}>{children}</a>}
export function DtfHome({products=[],catalogError=''}){
  const options = [
    { title: "gangSheetBuilder", body: "dtfGangBody", href: "/gang-sheet-builder", mark: "01", image: "gang-sheet-builder", imageAltTr: "Tek transfer filminde düzenlenmiş renkli gang sheet baskı tasarımları", imageAltEn: "Colorful print designs arranged together on one gang sheet transfer film" },
    { title: "dtfMeter", body: "dtfMeterBody", href: "/dtf/upload", mark: "02", image: "dtf-meter-print", imageAltTr: "Endüstriyel DTF yazıcıdan çıkan uzun desenli transfer filmi", imageAltEn: "Industrial DTF printer producing a long roll of printed transfer film" },
    { title: "dtfReady", body: "dtfReadyBody", href: "/dtf/ready-transfers", mark: "03", image: "ready-dtf-transfers", imageAltTr: "Ayrı film parçaları üzerinde hazır renkli DTF transfer desenleri", imageAltEn: "Ready-to-press colorful DTF designs on individual transfer film pieces" },
    { title: "dtfWholesale", body: "dtfWholesaleBody", href: "/dtf/wholesale", mark: "04", image: "wholesale-dtf", imageAltTr: "Toptan üretim için DTF transfer ruloları ve toplu transfer paketleri", imageAltEn: "DTF transfer rolls and bulk transfer batches prepared for wholesale production" },
  ]
  return (
    <div data-testid="dtf-first-home" className="bg-[#FAF9F6] text-[#222325]">
      <section className="bg-[#222325] text-[#FAF9F6] original-hero">
        <div className="content-container grid lg:grid-cols-2 gap-8 items-center py-12 sm:py-16">
          <div>
            <p className="text-[#B29460] text-xs font-bold tracking-[.25em] mb-5">NIZAMLAR / DTF TRANSFER</p>
            <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.08] max-w-xl">{t("dtfHeading")}</h1>
            <p className="text-white/70 mt-6 max-w-lg leading-relaxed">{t("dtfDescription")}</p>
            <div className="flex flex-wrap gap-3 mt-8">
              <Link href="/gang-sheet-builder" data-testid="dtf-hero-create" className="rounded-md bg-[#B29460] px-5 py-3 text-[#222325] font-bold text-sm">{t("dtfCreate")} →</Link>
              <Link href="/dtf/upload" data-testid="dtf-hero-upload" className="rounded-md border border-white/30 px-5 py-3 font-semibold text-sm">{t("dtfUpload")}</Link>
            </div>
            <p className="text-xs text-white/60 mt-6">{t("transferOnly")}</p>
          </div>
          <figure className="min-w-0 m-0"><TransferFilm /><figcaption className="text-center text-[10px] text-white/50 mt-2">{t("dtfVisualCaption")}</figcaption></figure>
        </div>
      </section>
      <section id="dtf-services" data-testid="dtf-sales-options" className="content-container py-10 grid sm:grid-cols-2 xl:grid-cols-4 gap-5" aria-label={t("dtfPrint")}>
        {options.map((option) => <article key={option.mark} className="group border border-[#B29460]/30 rounded-lg p-5 flex flex-col">
          <div className="flex items-center justify-between text-[#B29460] text-xs font-bold"><span>{option.mark} / DTF</span><span aria-hidden="true">↗</span></div>
          <div data-dtf-service-media className="relative h-36 w-full shrink-0 overflow-hidden rounded-md bg-[#F3EFE7]">
            <img
              src={serviceImages[option.image]}
              alt={option.imageAltTr}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out motion-safe:group-hover:scale-[1.04] motion-safe:group-focus-within:scale-[1.04] motion-reduce:transition-none"
            />
          </div>
          <h2 className="text-xl font-bold mt-4">{t(option.title)}</h2><p className="text-sm text-[#49372E] mt-3 flex-1">{t(option.body)}</p>
          <Link href={option.href} className="font-bold text-sm mt-5 underline underline-offset-4">{option.mark === "03" ? "Kataloğu keşfet" : option.mark === "04" ? "Teklif bilgisi" : t("dtfOrder")} →</Link>
        </article>)}
      </section>
      <RackSection />
      <HomeShop products={products} error={catalogError} />
      <DtfTools />
      <Studio />
      <section id="ready-transfers" className="content-container py-10 border-t border-[#B29460]/20">
        <h2 className="text-2xl font-bold">{t("dtfReady")}</h2>
        <p className="text-sm text-[#49372E] mt-4">{t("dtfReadyBody")}</p>
        <p className="text-sm text-[#49372E] mt-2">Hazır transfer kataloğu henüz doğrulanmadı.</p>
      </section>
      <section className="content-container py-10 border-t border-[#B29460]/20">
        <h2 className="text-2xl sm:text-3xl font-bold">{t("dtfOrders")}</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-7">{(["dtfStep1", "dtfStep2", "dtfStep3", "dtfStep4"]).map((key, i) => <li key={key} className="flex gap-3 items-center"><span className="text-[#B29460] font-bold text-3xl">0{i + 1}</span><span className="text-sm font-semibold">{t(key)}</span></li>)}</ol>
      </section>
      <section className="content-container py-10 grid md:grid-cols-2 gap-8 border-t border-[#B29460]/20">
        <div><h2 className="text-2xl font-bold">{t("dtfPriceTitle")}</h2>
          <p className="mt-4 text-sm text-[#49372E]">{t("dtfPricePending")}</p>
        </div>
        <div id="wholesale" className="bg-[#49372E] text-[#FAF9F6] rounded-lg p-7"><h2 className="text-2xl font-bold">{t("dtfWholesale")}</h2><p className="text-sm leading-relaxed mt-4 text-white/80">{t("dtfWholesaleBody")}</p><a href="https://nizamlarbaski.com/iletisim/" className="inline-block mt-6 text-[#B29460] font-bold">{t("dtfQuote")} →</a></div>
      </section>
      <section id="application-guide" className="content-container py-10 border-t border-[#B29460]/20"><h2 className="text-2xl font-bold">{t("dtfQuality")}</h2><p className="text-[#49372E] mt-4 max-w-3xl leading-relaxed">{t("dtfQualityBody")}</p><p className="mt-5 text-sm">{t("dtfFaq3Body")} Üretime özel uygulama ayarları henüz yayınlanmadı.</p></section>
      <section id="faq" className="content-container py-10 border-t border-[#B29460]/20"><h2 className="text-2xl font-bold mb-5">{t("faq")}</h2>{([1, 2, 3]).map((i) => <details key={i} className="border-b border-[#B29460]/20 py-4"><summary className="font-semibold cursor-pointer">{t(`dtfFaq${i}`)}</summary><p className="text-sm text-[#49372E] mt-3 max-w-3xl">{t(`dtfFaq${i}Body`)}</p></details>)}</section>
      <section className="bg-[#eeeae2] mt-4"><div className="content-container py-10 flex flex-wrap gap-5 items-center justify-between"><div><h2 className="text-2xl font-bold">{t("dtfTextiles")}</h2><p className="text-sm text-[#49372E] mt-2">{t("dtfTextileBody")}</p></div><Link href="/textiles" data-testid="dtf-textiles-link" className="border border-[#49372E] rounded px-5 py-3 text-sm font-bold">{t("homeCollection")} →</Link></div></section>
    </div>
  )
}
