// services.json-ийн ангиллын монгол нэр ба өнгө (зардлын задаргаанд)
export const CATEGORY: Record<string, { label: string; color: string }> = {
  streaming: { label: "Кино, видео", color: "#0B1F5E" },
  music: { label: "Хөгжим", color: "#00875A" },
  software: { label: "Програм хангамж", color: "#3B5BDB" },
  ai: { label: "AI хэрэгсэл", color: "#8EE04F" },
  cloud: { label: "Үүлэн хадгалалт", color: "#5A9BD5" },
  apps: { label: "Апп", color: "#B07A10" },
  education: { label: "Боловсрол", color: "#7C5CBF" },
  work: { label: "Ажил", color: "#2F6410" },
  shopping: { label: "Худалдаа", color: "#D97757" },
};
export const OTHER = { label: "Бусад", color: "#9AA1B4" };
export const categoryOf = (key: string | null) => (key && CATEGORY[key]) || OTHER;
