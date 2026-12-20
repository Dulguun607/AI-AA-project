"use client";
import { FamilyMembers } from "@/components/FamilyMembers";
import { FamilyBlock, FamilySummary } from "@/components/MoneyExtras";
import { DarkPanel, Eyebrow, PageHeader } from "@/components/ui";
import { Icon } from "@/components/icons";

// §11 — Гэр бүл: гишүүн урих, удирдах, давхар төлж буй үйлчилгээ (FR-29, BR-29)
export default function FamilyPage() {
  return (
    <div>
      <PageHeader eyebrow="Хамтдаа" title="Гэр бүл багц"
        description="Гэр бүлийн гишүүдээ нэмж, давхар төлж буй захиалгаа олж, гэр бүлийн багцаар хэмнээрэй." />
      <FamilySummary />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <FamilyMembers />
          <FamilyBlock reloadKey={0} className="mt-8" />
        </div>

        <DarkPanel>
          <Eyebrow onDark>Хэрхэн ажилладаг вэ</Eyebrow>
          <h2 className="mt-2 text-[20px] font-bold">Урилгаар нэгдэнэ</h2>
          <ol className="mt-5 space-y-3">
            {[
              { t: "Гишүүний Gmail хаягийг оруулна", d: "Урилга тэр хаяг руу имэйлээр очно." },
              { t: "Тэр хүн өөрөө баталгаажуулна", d: "Өөрийн Gmail-ээр нэвтэрч зөвшөөрнө." },
              { t: "Давхардал харагдана", d: "Хоёулаа төлдөг үйлчилгээ л гарна." },
            ].map((s, i) => (
              <li key={s.t} className="flex gap-3 rounded-btn border border-white/10 bg-white/[0.05] px-3 py-3">
                <span className="num inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-lime text-small font-bold text-navy">0{i + 1}</span>
                <div>
                  <div className="text-small font-semibold">{s.t}</div>
                  <div className="text-[12px] text-white/65">{s.d}</div>
                </div>
              </li>
            ))}
          </ol>
          <div className="mt-5 flex gap-2.5 text-small text-white/75">
            <Icon name="lock" className="mt-0.5 h-4 w-4 shrink-0 text-lime" />
            Бусад захиалга, бүртгэл, эрсдэл, картын мэдээлэл хэзээ ч хуваалцагдахгүй. Хүссэн үедээ гарч болно.
          </div>
        </DarkPanel>
      </div>
    </div>
  );
}
