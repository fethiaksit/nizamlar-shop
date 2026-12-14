import type {GarmentKind, GarmentPrint} from "./garment";
export function getLogoPrintForGarment(
  kind: GarmentKind,
  colorName: string,
): GarmentPrint {
  const norm = colorName.toLocaleLowerCase("tr-TR").trim()
  const isLight =
    norm.includes("beyaz") ||
    norm.includes("krem") ||
    norm.includes("ekru") ||
    norm.includes("bej") ||
    norm.includes("white")

  if (kind === "tee") {
    if (isLight) {
      return {
        kind: "nizamlar",
        style: "tee-chest-and-center",
        primaryInk: "#222325",
        accentInk: "#8F703D",
        badgeBg: "#222325",
        badgeBorder: "#B29460",
        subtitle: "B A S K I   ·   A T E L I E R",
        code: "NİZAMLAR BASKI  ·  240 GSM PENYE",
      }
    }
    return {
      kind: "nizamlar",
      style: norm.includes("antrasit")
        ? "tee-atelier-minimal"
        : "tee-chest-and-center",
      primaryInk: "#F8F6F0",
      accentInk: "#C4A774",
      badgeBg: "#161718",
      badgeBorder: "#B29460",
      subtitle: "P R E M I U M   ·   T E K S T İ L",
      code: "NİZAMLAR BASKI  ·  240 GSM PENYE",
    }
  }

  if (kind === "sweater") {
    if (isLight) {
      return {
        kind: "nizamlar",
        style: "sweater-embroidery",
        primaryInk: "#222325",
        accentInk: "#8A6B39",
        badgeBg: "#222325",
        badgeBorder: "#B29460",
        subtitle: "ESSENTIAL TRİKO KAZAK  ·  ATELIER",
      }
    }
    return {
      kind: "nizamlar",
      style: "sweater-atelier-crest",
      primaryInk: "#F8F6F0",
      accentInk: "#C4A774",
      badgeBg: "#191A1B",
      badgeBorder: "#C4A774",
      subtitle: "ESSENTIAL TRİKO KAZAK  ·  ATELIER",
    }
  }

  // Sweatshirt (crewneck)
  if (isLight) {
    return {
      kind: "nizamlar",
      style: "sweatshirt-embossed",
      primaryInk: "#222325",
      accentInk: "#49372E",
      badgeBg: "#222325",
      badgeBorder: "#B29460",
      subtitle: "SIGNATURE 3 İPLİK ŞARDONLU  ·  340 GSM",
    }
  }
  return {
    kind: "nizamlar",
    style: "sweatshirt-signature",
    primaryInk: "#F8F6F0",
    accentInk: "#C4A774",
    badgeBg: "#161718",
    badgeBorder: "#C4A774",
    subtitle: "SIGNATURE 3 İPLİK ŞARDONLU  ·  340 GSM",
  }
}

