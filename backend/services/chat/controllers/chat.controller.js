import mongoose from "mongoose";
import Conversation from "../models/conversation.model.js";

export const createConversation = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] || "guest_user";
    console.log("Creating conversation for userId:", userId);
    const conversation = await Conversation.create({
      userId: userId
    });

    res.json(conversation);
  } catch (error) {
    console.error("Create conversation error:", error);
    res.status(500).json({
      message: error.message
    });
  }
};

export const getConversations = async (req, res) => {
  try {
    const userId = req.headers["x-user-id"] || "guest_user";
    const conversations = await Conversation.find({
      userId: userId
    })
    .sort({
      isPinned: -1,
      updatedAt: -1
    });

    res.json(conversations);
  } catch (error) {
    console.error("Get conversations error:", error);
    res.status(500).json({
      message: error.message
    });
  }
};

import Message from "../models/message.model.js";

export const saveMessage = async (req, res) => {
  try {
    const {
      conversationId,
      role,
      content,
      images,
      artifacts
    } = req.body;

    if (!conversationId || !mongoose.Types.ObjectId.isValid(conversationId)) {
      console.warn("Invalid conversationId provided to saveMessage:", conversationId);
      return res.status(400).json({ message: "Invalid conversationId" });
    }

    const message = await Message.create({
      conversationId,
      role,
      images: images || [],
      content: typeof content === "string" ? content : (content ? JSON.stringify(content) : ""),
      artifacts: artifacts || []
    });

    res.json(message);
  } catch (error) {
    console.error("Save message error:", error);
    res.status(500).json({
      message: error.message
    });
  }
};



export const getMessages =async(req,res)=>{

 try{

  const messages =await Message.find({

   conversationId:
   req.params.id

  })
  .sort({
   createdAt:1
  });

  res.json(
   messages
  );

 }catch(error){

  res.status(500).json({
   message:error.message
  });

 }

}


export const updateConversation=async (req,res)=>{
try {
    const {conversationId,title,isPinned}=req.body;
    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (isPinned !== undefined) updateData.isPinned = isPinned;

    const conversation=await Conversation.findByIdAndUpdate(conversationId, updateData, { new: true });
    res.json(conversation);
 }catch(error){
  res.status(500).json({
   message:error.message
  });
 }
}

export const deleteConversation = async (req, res) => {
  try {
    const { conversationId } = req.body;
    if (!conversationId) {
      return res.status(400).json({ message: "conversationId is required" });
    }
    await Conversation.findByIdAndDelete(conversationId);
    await Message.deleteMany({ conversationId });
    res.json({ success: true, message: "Conversation deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.body;
    if (!messageId) {
      return res.status(400).json({ message: "messageId is required" });
    }
    await Message.findByIdAndDelete(messageId);
    res.json({ success: true, message: "Message deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};