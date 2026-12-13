const mongoose = require("mongoose");
const TailorProfile = require("../models/TailorProfile");
const OrderRequest = require("../models/OrderRequest");
const { addWorkingDays } = require("../services/smartCalendarService");

const activeStatuses = ["PENDING", "ACCEPTED", "IN_PROGRESS", "TRIAL_DONE", "READY_FOR_DELIVERY"];

async function getCalendarSlots(req, res, next) {
  try {
    const tailorId = req.params.tailorId;

    const profile = await TailorProfile.findOne({
      $or: [
        ...(mongoose.Types.ObjectId.isValid(tailorId) ? [{ _id: tailorId }] : []),
        { user: tailorId },
      ],
    });
    if (!profile) return res.status(404).json({ message: "Tailor calendar not found" });

    const start = req.query.from ? new Date(req.query.from) : new Date();
    const dayCount = Math.min(Math.max(Number(req.query.days) || 30, 1), 90);
    const workDays = Math.min(Math.max(Number(req.query.workingDays) || 5, 1), 90);
    if (Number.isNaN(start.getTime())) {
      return res.status(400).json({ message: "from must be a valid date" });
    }
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setUTCDate(end.getUTCDate() + dayCount + 1);

    const relevantOrders = await OrderRequest.find({
      tailor: tailorId,
      status: { $in: activeStatuses },
      targetDeliveryDate: { $gte: start, $lt: end },
    });

    const workload = new Map();
    for (const order of relevantOrders) {
      const dateKey = new Date(order.targetDeliveryDate).toISOString().slice(0, 10);
      workload.set(dateKey, (workload.get(dateKey) || 0) + 1);
    }

    const blockedDates = (profile.blockedDates || []).map((date) => new Date(date).toISOString().slice(0, 10));
    const blocked = new Set(blockedDates);
    const slots = [];
    for (let offset = 0; offset < dayCount; offset += 1) {
      const date = new Date(start);
      date.setUTCDate(date.getUTCDate() + offset);
      const dateKey = date.toISOString().slice(0, 10);
      const count = workload.get(dateKey) || 0;
      const weekday = date.getUTCDay();
      slots.push({
        date: dateKey,
        available: weekday !== 0 && weekday !== 6 && !blocked.has(dateKey) && count < (profile.maxDailyOrders || 4),
        blocked: blocked.has(dateKey),
        scheduledOrders: count,
        remainingCapacity: Math.max(0, (profile.maxDailyOrders || 4) - count),
        estimatedCompletionDate: addWorkingDays(date, workDays, profile.blockedDates || [])
          .toISOString()
          .slice(0, 10),
      });
    }

    return res.status(200).json({
      tailorId,
      maxDailyOrders: profile.maxDailyOrders || 4,
      blockedDates,
      slots,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { getCalendarSlots };
