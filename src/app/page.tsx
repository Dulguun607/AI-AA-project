"use client";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PasswordCheck } from "@/components/PasswordCheck";
import { ManualAddModal } from "@/components/ManualAddModal";
import { Footer, MockBanner, TopBar } from "@/components/TopBar";
import { Icon, type IconName } from "@/components/icons";
import { Button, Card, DarkPanel, Eyebrow, Notice, ServiceAvatar } from "@/components/ui";
import { useStatus } from "@/components/useStatus";

// §1 — Нүүр. Дараалал: гарчиг → нууц үгийн шалгуур → Gmail холбох. Дарааллыг бүү соль.
function Landing() {
  const { status } = useStatus();
  const router = useRouter();
  const params = useSearchParams();
  const error = params.get("error");
  const [redirecting, setRedirecting] = useState(false);
  const [manualOpen, setManualOpen] = useState(false);

  useEffect(() => {
    if (status?.loggedIn && !error) router.replace("/money"); // Холбогдсон → /money
  }, [status, error, router]);

  return (
    <>
      <TopBar status={status} />
      {status?.mock && <MockBanner />}
      <main className="mx-auto max-w-shell px-4 sm:px-6">
        <section className="grid items-start gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_1fr] lg:gap-12">
          <div className="flex flex-col gap-6">
            <div>
              <span className="inline-flex rounded-badge bg-brand/10 px-3 py-1 text-[12px] font-bold uppercase tracking-[0.12em] text-brand">Subscription tracker</span>
              <h1 className="mt-4 text-[40px] font-bold leading-[46px] tracking-tight text-navy sm:text-[52px] sm:leading-[58px]">
                Таны имэйл <span className="text-brand">юу мэддэг</span> вэ?
              </h1>
              <p className="mt-4 max-w-[52ch] text-[17px] leading-[28px] text-text-2">
                Нэг скан. Хоёр хариулт — та сард хэд төлж байна, таны мэдээлэл хаана эрсдэлд байна.
              </p>
            </div>

            <PasswordCheck loggedIn={!!status?.loggedIn} />

            {error && (
              <Notice action={error === "access_denied" && status?.loggedIn ? <Button variant="secondary" onClick={() => setManualOpen(true)}>Гараар нэмэх</Button> : undefined}>
                {error === "access_denied"
                  ? "Зөвшөөрөл олгогдоогүй тул илрүүлэлт эхлэхгүй. Subscription гараар нэмэх боломжтой."
                  : "Холбох үед алдаа гарлаа. Дахин оролдоно уу."}
              </Notice>
            )}

            <Card className="p-6">
              <div id="connect" />
              <div className="flex items-center gap-3">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand/10 text-brand"><Icon name="mail" /></span>
                <h2 className="text-[18px] font-bold text-navy">Gmail-ээ холбоод subscription төлбөр татагдахаас өмнө мэдэгдэл авдаг болоорой.</h2>
              </div>
              <ul className="mt-4 space-y-2 text-text-2">
                <li className="flex gap-2.5"><Icon name="mail" className="mt-[3px] h-4 w-4 shrink-0 text-brand" />Таны имэйлээс зөвхөн subscription үйлчилгээнүүдийн мэдээллийг харна.</li>
                <li className="flex gap-2.5"><Icon name="shield" className="mt-[3px] h-4 w-4 shrink-0 text-brand" />Таны өмнөөс имэйл илгээх, засах, устгах үйлдэл хийхгүй.</li>
                <li className="flex gap-2.5"><Icon name="lock" className="mt-[3px] h-4 w-4 shrink-0 text-brand" />Таны имэйл дэх мэдээллийг огт хадгалахгүй.</li>
              </ul>
              <Button
                className="mt-5 h-12 w-full text-[16px]"
                loading={redirecting}
                onClick={() => {
                  setRedirecting(true);
                  window.location.href = "/api/auth/login";
                }}
              >
                {redirecting ? "Google руу шилжиж байна…" : <>Gmail хаягаа холбох <Icon name="arrow" className="h-4 w-4" /></>}
              </Button>
              <p className="mt-2 text-center text-small text-text-2">Subscription үйлчилгээгээ нэг дороос харахын тулд Gmail холбохыг зөвшөөрч байна.</p>
            </Card>
          </div>

          <PreviewPanel />
        </section>

        <section className="border-t border-border py-12">
          <Eyebrow>Үйлчилгээний давуу талууд</Eyebrow>
          <h2 className="mt-2 text-[28px] font-bold tracking-tight text-navy">Бүх subscription-ээ нэг дороос харах боломж</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f, i) => (
              <Card key={f.title} className="p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-navy/[0.06] text-navy"><Icon name={f.icon} /></span>
                  <span className="num text-small font-bold text-brand">0{i + 1}</span>
                </div>
                <h3 className="mt-4 text-[17px] font-bold text-navy">{f.title}</h3>
                <p className="mt-1 text-small text-text-2">{f.text}</p>
              </Card>
            ))}
          </div>
        </section>
      </main>
      <Footer />
      <ManualAddModal open={manualOpen} onClose={() => setManualOpen(false)} onAdded={() => router.push("/money")} />
    </>
  );
}

const FEATURES: { icon: IconName; title: string; text: string }[] = [
  { icon: "timeline", title: "Subscription түүхээ харах", text: "Имэйлээ холбосон үйлчилгээний түүхүүдийг нэг дороос хараарай." },
  { icon: "money", title: "Урьдчилж мэдэх", text: "Ашиглахаа больсон үйлчилгээний төлбөр татагдахаас өмнө сануулга аваарай." },
  { icon: "shield", title: "Хялбар journey", text: "Ашиглах шаардлагагүй болсон үйлчилгээгээ хялбараар цуцлаарай." },
  { icon: "legacy", title: "Гэр бүлээрээ ашиглах", text: "Цахим хөрөнгийн жагсаалтыг итгэмжит хүндээ хэвлэж үлдээх." },
];

/** Баруун талын хар хөх жишээ самбар — бодит өгөгдөл биш, "Жишээ" гэж тэмдэглэсэн */
function PreviewPanel() {
  return (
    <DarkPanel className="lg:sticky lg:top-8">
      <div className="flex items-center justify-between">
        <Eyebrow onDark>Таны сарын тойм</Eyebrow>
        <span className="rounded-badge bg-lime px-2.5 py-0.5 text-[12px] font-bold text-navy">Жишээ</span>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-btn border border-white/10 bg-navy-2/70 p-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-white/60">Сарын зардал</div>
          <div className="num mt-1 text-[26px] font-bold text-lime">225,094₮</div>
        </div>
        <div className="rounded-btn border border-white/10 bg-navy-2/70 p-4">
          <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-white/60">Эрсдэлтэй бүртгэл</div>
          <div className="num mt-1 text-[26px] font-bold text-white">3</div>
        </div>
      </div>
      <div className="mt-4 overflow-hidden rounded-btn bg-white text-text">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <span className="text-small font-bold text-navy">Анхаарах</span>
          <span className="rounded-badge bg-brand/10 px-2 text-[12px] font-semibold text-brand">2 зүйл</span>
        </div>
        {[
          { n: "Spotify", d: "8 сар ашиглаагүй бололтой", a: "24,900₮" },
          { n: "Canva", d: "2019 оны алдагдалд өртсөн", a: "Нууц үг" },
        ].map((r) => (
          <div key={r.n} className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
            <ServiceAvatar name={r.n} />
            <div className="min-w-0 flex-1">
              <div className="text-small font-semibold text-navy">{r.n}</div>
              <div className="text-[12px] text-text-2">{r.d}</div>
            </div>
            <span className="num text-small font-bold text-navy">{r.a}</span>
          </div>
        ))}
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-btn bg-lime px-4 py-3 text-navy">
        <Icon name="bell" className="h-[18px] w-[18px] shrink-0" />
        <div>
          <div className="text-small font-bold">Төлбөрөөс 3 хоногийн өмнө сануулна</div>
          <div className="text-[12px] text-navy/70">Мартагдсан захиалгаа цаг тухайд нь цуцал</div>
        </div>
      </div>
    </DarkPanel>
  );
}

export default function Page() {
  return (
    <Suspense>
      <Landing />
    </Suspense>
  );
}
