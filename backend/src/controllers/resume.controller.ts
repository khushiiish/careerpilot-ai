import { AuthRequest } from "../middlewares/auth.middleware";
import logger from "../utils/logger";
import { Response } from "express";
import prisma from "../lib/prisma";
import { extractTextFromPdf, UnreadablePdfError } from "../utils/pdfExtractor";
import { parseResumeWithGemini, ResumeParsingUnavailableError } from "../services/resumeParser.service";




export async function uploadResume(req:AuthRequest,res:Response):Promise<void>{
    try{
        const userId=req.userId;
        const file=req.file;

        if(!file){
            res.status(400).json({status:"error",message:"No file uploaded"})
            return
        };
        if(!userId){
            res.status(401).json({status:"error",message:"Unauthorized"});
            return
        }
        logger.info("Resume upload,extracting text",{
            userId
        });

        const rawText = await extractTextFromPdf(file.buffer);
        if(!rawText || rawText.length <50){
            res.status(400).json({
                status:"error",
                message:"Could not extract enough text from this PDF. Upload a PDF with selectable text."
            });
            return;
        }

        logger.info("Sending resume text to Gemini for parsing",{ userId });
        const parsedData=await parseResumeWithGemini(rawText);

        const resume=await prisma.resume.create({
            data:{
                userId,
                originalName:file.originalname,
                parsedText:rawText,
                parsedSkills: { ...parsedData }
            }
        })

        logger.info("Resume parsed and saved", {userId, resumeId:resume.id });

        res.status(201).json({
            status:"success",
            resume: {
                id:resume.id,
                originalName: resume.originalName,
                parsedData,
            }
        })



    }catch(err){
        if (err instanceof UnreadablePdfError) {
            res.status(400).json({ status: "error", message: err.message });
            return;
        }
        if (err instanceof ResumeParsingUnavailableError) {
            res.status(503).json({ status: "error", message: err.message });
            return;
        }
        logger.error("Resume upload failed",{error:(err as Error).message});
        res
        .status(500)
        .json({status:"error",message:"Failed to process resume"})

    }
}

export async function getMyResumes(
    req:AuthRequest,
    res:Response,
):Promise<void>{
    try{

        const userId=req.userId;
        const resumes=await prisma.resume.findMany({
            where:{userId},
            orderBy:{createdAt:"desc"},
            select:{
                id:true,
                originalName:true,
                parsedSkills:true,
                atsScore:true,
                createdAt:true
            }
        });

        res.status(200).json({status:"success",resumes})

    }catch(err){
        logger.error("Failed to fetch resumes",{ error:(err as Error).message });

    res
    .status(500)
    .json({ status:"error", message: "Failed to fetch resumes "});
    }
}
