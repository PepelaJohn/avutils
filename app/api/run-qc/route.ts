import { NextRequest, NextResponse } from "next/server";
import { parseOasesFile } from "@/lib/parseOases";
import { parseWingtracFile } from "@/lib/parseWingtrac";
import { parseUtilisationTemplate, generateFilledUtilisationExcel } from "@/lib/parseUtilisation";
import { fillUtilisationFromOases, runQC } from "@/lib/qcEngine";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const oasesFile = formData.get("oasesFile") as File | null;
    const wingtracFile = formData.get("wingtracFile") as File | null;
    const utilisationFile = formData.get("utilisationFile") as File | null;
    const aircraft = formData.get("aircraft") as string | null;
    const month = formData.get("month") as string | null;

    if (!oasesFile || !wingtracFile || !utilisationFile || !aircraft || !month) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    const oasesBuffer = Buffer.from(await oasesFile.arrayBuffer());
    const utilBuffer = Buffer.from(await utilisationFile.arrayBuffer());
    const wingtracText = await wingtracFile.text();

    const oasesRows = parseOasesFile(oasesBuffer);
    const wingtracRows = parseWingtracFile(wingtracText);

    // Build utilisation from oases first
    const utilisationEntries = fillUtilisationFromOases(oasesRows, month, aircraft);

    // Run QC
    const qcResult = runQC(utilisationEntries, wingtracRows, oasesRows, aircraft, month);

    // Generate Excel with flags
    const filledBuffer = generateFilledUtilisationExcel(utilBuffer, aircraft, qcResult.entries);

    return NextResponse.json({
      qcResult,
      excelBase64: filledBuffer.toString("base64"),
    });
  } catch (err) {
    console.error("QC error:", err);
    return NextResponse.json(
      { error: "Failed to run QC: " + String(err) },
      { status: 500 }
    );
  }
}
