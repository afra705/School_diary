import { toNodeHandler } from "better-auth/node";
import cors from "cors";
import express, { Application, Request, Response } from "express";
import { getAuth } from "./config/auth";
import attendanceRouter from "./routes/attendance.routes";
import classRouter from "./routes/class.routes";
import dailyDiaryRouter from "./routes/daily-diary.routes";
import homeworkRouter from "./routes/homework.routes";
import leaveRouter from "./routes/leave.routes";
import parentStudentRouter from "./routes/parent-student.routes";
import studentRouter from "./routes/student.routes";
import testRouter from "./routes/test.routes";
import userRouter from "./routes/user.routes";

const app: Application = express();

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:3000",
    credentials: true,
  })
);

app.all("/api/auth/{*splat}", (req: Request, res: Response) => {
  return toNodeHandler(getAuth())(req, res);
});

app.use(express.json());

app.get("/api/v1/health", (_req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "School Diary API is running",
  });
});

app.use("/api/v1/test", testRouter);
app.use("/api/v1/parent-students", parentStudentRouter);
app.use("/api/v1/classes", classRouter);
app.use("/api/v1/students", studentRouter);
app.use("/api/v1/daily-diaries", dailyDiaryRouter);
app.use("/api/v1/attendance", attendanceRouter);
app.use("/api/v1/leave-applications", leaveRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/homeworks", homeworkRouter);

export default app;
