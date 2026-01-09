import { NextResponse } from "next/server";

export async function GET() {
  try {
    const res = await fetch("https://bible-api.com/?random=verse&translation=almeida"); 
    const data = await res.json();

    return NextResponse.json({
      text: data.text,
      reference: data.reference
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Erro ao buscar versículo" },
      { status: 500 }
    );
  }
}
