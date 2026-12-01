const { GoogleGenAI } = require("@google/genai");
const { z } = require("zod");

const ai = new GoogleGenAI({
  apiKey: process.env.GOOGLE_GENAI_API_KEY
});

const interviewInputSchema = z.object({
  jobDescription: z.string().trim().min(1),
  resume: z.string().default(""),
  selfDescription: z.string().default("")
});


const interviewReportSchema = z.object({
  matchScore: z.number().int().min(0).max(100)
    .describe("A score from 0 to 100 indicating how well the candidate matches the job."),
  technicalQuestions: z.array(z.object({
    question: z.string().describe("A technical question that could be asked in the interview."),
    intention: z.string().describe("The competency the interviewer wants to assess."),
    answer: z.string().describe("How to answer, including key points and an appropriate approach.")
  })).describe("Technical interview questions, their intentions, and suggested answers."),
  behavioralQuestions: z.array(z.object({
    question: z.string().describe("A behavioral question that could be asked in the interview."),
    intention: z.string().describe("The behavior or competency the interviewer wants to assess."),
    answer: z.string().describe("How to answer, using relevant evidence from the candidate's experience.")
  })).describe("Behavioral interview questions, their intentions, and suggested answers."),
  skillGaps: z.array(z.object({
    skill: z.string().describe("A job requirement not demonstrated clearly in the candidate's profile."),
    severity: z.enum(["low", "medium", "high"])
      .describe("How important this gap is to the role and its likely impact.")
  })).describe("Candidate skill gaps and their severity."),
  preparationPlan: z.array(z.object({
    day: z.number().int().min(1).describe("Preparation day number, starting at 1."),
    focus: z.string().describe("The main topic for this preparation day."),
    tasks: z.array(z.string()).describe("Specific tasks to complete that day.")
  })).describe("A day-wise plan to prepare for the interview.")
});

async function generateInterviewReport(input = sampleInput) {
  const candidate = interviewInputSchema.parse(input);
  const prompt = `Generate a comprehensive interview report using the candidate information below.

${JSON.stringify(candidate, null, 2)}

Use only evidence in the supplied information. Do not invent experience. Identify missing job requirements as skill gaps, and make suggested answers honest and specific to the candidate.`;

  const response = await ai.interactions.create({
    model: "gemini-3.5-flash-lite",
    input: prompt,
    response_format: {
      type: "text",
      mime_type: "application/json",
      schema: z.toJSONSchema(interviewReportSchema)
    }
  });

  if (typeof response.output_text !== "string" || !response.output_text.trim()) {
    throw new Error("Gemini returned no interview report.");
  }

  const report = interviewReportSchema.parse(JSON.parse(response.output_text));
  const result = { ...candidate, ...report };

  console.log("Generated interview report:\n", JSON.stringify(result, null, 2));
  return result;
}

module.exports = generateInterviewReport;
