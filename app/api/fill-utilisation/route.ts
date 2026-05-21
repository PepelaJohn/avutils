import { NextRequest, NextResponse } from "next/server";
import { parseOasesFile } from "@/lib/parseOases";
import { parseUtilisationTemplate, generateFilledUtilisationExcel } from "@/lib/parseUtilisation";
import { fillUtilisationFromOases } from "@/lib/qcEngine";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const oasesFile = formData.get("oasesFile") as File | null;
    const utilisationFile = formData.get("utilisationFile") as File | null;
    const aircraft = formData.get("aircraft") as string | null;
    const month = formData.get("month") as string | null;

    if (!oasesFile || !utilisationFile || !aircraft || !month) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const oasesBuffer = Buffer.from(await oasesFile.arrayBuffer());
    const utilBuffer = Buffer.from(await utilisationFile.arrayBuffer());

    const oasesRows = parseOasesFile(oasesBuffer);
    const entries = fillUtilisationFromOases(oasesRows, month, aircraft);

    // Generate filled Excel
    const filledBuffer = generateFilledUtilisationExcel(utilBuffer, aircraft, entries);

    return NextResponse.json({
      entries,
      excelBase64: filledBuffer.toString("base64"),
      totalFlights: entries.reduce((s, e) => s + e.sectors.length, 0),
    });
  } catch (err) {
    console.error("Fill error:", err);
    return NextResponse.json(
      { error: "Failed to fill utilisation: " + String(err) },
      { status: 500 }
    );
  }
}
