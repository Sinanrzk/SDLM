"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getComments = exports.createComment = void 0;
const database_1 = require("../config/database");
const socket_1 = require("../websocket/socket");
const createComment = async (req, res) => {
    try {
        const { commentableType, commentableId, content, mentions } = req.body;
        const userId = req.user.id;
        let taskExists, bugExists;
        let taskId = null;
        let bugId = null;
        if (commentableType === 'TASK') {
            taskExists = await database_1.prisma.task.findUnique({ where: { id: commentableId } });
            if (!taskExists) {
                res.status(404).json({ message: 'Task not found' });
                return;
            }
            taskId = commentableId;
        }
        else if (commentableType === 'BUG') {
            bugExists = await database_1.prisma.bug.findUnique({ where: { id: commentableId } });
            if (!bugExists) {
                res.status(404).json({ message: 'Bug not found' });
                return;
            }
            bugId = commentableId;
        }
        const comment = await database_1.prisma.comment.create({
            data: {
                userId,
                content,
                mentions,
                taskId,
                bugId,
            },
            include: {
                user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
            },
        });
        (0, socket_1.getIO)().emit(`${commentableType.toLowerCase()}:${commentableId}:comment_added`, comment);
        res.status(201).json(comment);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.createComment = createComment;
const getComments = async (req, res) => {
    try {
        const type = req.params.type;
        const id = req.params.id;
        const whereClause = {};
        if (type === 'TASK')
            whereClause.taskId = id;
        else if (type === 'BUG')
            whereClause.bugId = id;
        else {
            res.status(400).json({ message: 'Invalid comment type' });
            return;
        }
        const comments = await database_1.prisma.comment.findMany({
            where: whereClause,
            include: {
                user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
            },
            orderBy: { createdAt: 'asc' },
        });
        res.json(comments);
    }
    catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};
exports.getComments = getComments;
//# sourceMappingURL=commentController.js.map