import { NextResponse } from "next/server";
import { CommandRequestSchema } from "@/lib/actions/schema";
import { generateActions, LlmProviderError } from "@/lib/llm";

export async function POST(request: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  const parsedRequest = CommandRequestSchema.safeParse(body);
  if (!parsedRequest.success) {
    return NextResponse.json(
      { error: "Enter a short command and try again." },
      { status: 400 },
    );
  }

  try {
    const result = await generateActions({
      command: parsedRequest.data.command,
      snapshot: parsedRequest.data.snapshot,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    if (error instanceof LlmProviderError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    return NextResponse.json(
      { error: "Something went wrong while running that command." },
      { status: 500 },
    );
  }
}
