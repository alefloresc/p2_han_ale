import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export default async function handler(req, res) {
  const { pathname } = new URL(req.url, `http://${req.headers.host}`);

  console.log("🔥 REQUEST:", req.method, pathname);

  // CORS headers
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept"
  );
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET, POST, PATCH, DELETE, OPTIONS"
  );

  if (req.method === "OPTIONS") {
    return res.status(200).json({});
  }

  try {
    // ===== TEST =====
    if (pathname === "/api/test") {
      console.log("✅ Test endpoint hit");
      return res
        .status(200)
        .json({ status: "API working", timestamp: new Date().toISOString() });
    }

    // ===== GET ALL TRIPS =====
    if (pathname === "/api/trips" && req.method === "GET") {
      console.log("📋 Getting all trips");
      const trips = await prisma.trip.findMany({
        include: { cities: { include: { activities: true } } },
      });
      return res.status(200).json(trips);
    }

    // ===== CREATE TRIP =====
    if (pathname === "/api/trips" && req.method === "POST") {
      console.log("➕ Creating trip");
      const { name, cities } = req.body;
      const trip = await prisma.trip.create({
        data: {
          name,
          cities: {
            create: cities.map((city) => ({
              name: city.name,
              transport: city.transport,
              startDate: city.startDate,
              endDate: city.endDate,
              posX: city.position?.x || 100,
              posY: city.position?.y || 300,
            })),
          },
        },
        include: { cities: { include: { activities: true } } },
      });
      return res.status(201).json(trip);
    }

    // ===== DELETE TRIP =====
    if (pathname.startsWith("/api/trips/") && req.method === "DELETE") {
      const tripId = pathname.replace("/api/trips/", "");
      console.log("🗑️ Deleting trip:", tripId);

      try {
        await prisma.trip.delete({ where: { id: tripId } });
        console.log("✅ Trip deleted successfully");
        return res.status(200).json({ success: true, message: "Trip deleted" });
      } catch (error) {
        console.error("❌ Error deleting trip:", error);
        return res
          .status(500)
          .json({ error: "Failed to delete trip: " + error.message });
      }
    }

    // ===== CREATE CITY =====
    if (pathname === "/api/cities" && req.method === "POST") {
      console.log("➕ Creating city");
      const { tripId, name, transport, startDate, endDate, position } =
        req.body;
      const city = await prisma.city.create({
        data: {
          tripId,
          name,
          transport,
          startDate,
          endDate,
          posX: position?.x || 100,
          posY: position?.y || 300,
        },
        include: { activities: true },
      });
      return res.status(201).json(city);
    }

    // ===== UPDATE CITY POSITION =====
    if (pathname.startsWith("/api/cities/") && req.method === "PATCH") {
      const cityId = pathname.replace("/api/cities/", "");
      console.log("🔄 Updating city:", cityId);
      const { position } = req.body;

      try {
        const city = await prisma.city.update({
          where: { id: cityId },
          data: {
            posX: position?.x,
            posY: position?.y,
          },
          include: { activities: true },
        });
        console.log("✅ City updated");
        return res.status(200).json(city);
      } catch (error) {
        console.error("❌ Error updating city:", error);
        return res
          .status(500)
          .json({ error: "Failed to update city: " + error.message });
      }
    }

    // ===== DELETE CITY =====
    if (pathname.startsWith("/api/cities/") && req.method === "DELETE") {
      const cityId = pathname.replace("/api/cities/", "");
      console.log("🗑️ Deleting city:", cityId);

      try {
        await prisma.city.delete({ where: { id: cityId } });
        console.log("✅ City deleted successfully");
        return res.status(200).json({ success: true, message: "City deleted" });
      } catch (error) {
        console.error("❌ Error deleting city:", error);
        return res
          .status(500)
          .json({ error: "Failed to delete city: " + error.message });
      }
    }

    // ===== CREATE ACTIVITY =====
    if (pathname === "/api/activities" && req.method === "POST") {
      console.log("➕ Creating activity");
      const { cityId, name, type, color, startTime, endTime, notes, date } =
        req.body;
      const activity = await prisma.activity.create({
        data: {
          cityId,
          name,
          type: type || "other",
          color: color || "#F4D03F",
          startTime,
          endTime,
          notes: notes || "",
          date,
        },
      });
      return res.status(201).json(activity);
    }

    // ===== UPDATE ACTIVITY =====
    if (pathname.startsWith("/api/activities/") && req.method === "PATCH") {
      const activityId = pathname.replace("/api/activities/", "");
      console.log("🔄 Updating activity:", activityId);
      const { name, type, color, startTime, endTime, notes } = req.body;

      try {
        const activity = await prisma.activity.update({
          where: { id: activityId },
          data: { name, type, color, startTime, endTime, notes },
        });
        console.log("✅ Activity updated");
        return res.status(200).json(activity);
      } catch (error) {
        console.error("❌ Error updating activity:", error);
        return res
          .status(500)
          .json({ error: "Failed to update activity: " + error.message });
      }
    }

    // ===== DELETE ACTIVITY =====
    if (pathname.startsWith("/api/activities/") && req.method === "DELETE") {
      const activityId = pathname.replace("/api/activities/", "");
      console.log("🗑️ Deleting activity:", activityId);

      try {
        await prisma.activity.delete({ where: { id: activityId } });
        console.log("✅ Activity deleted successfully");
        return res
          .status(200)
          .json({ success: true, message: "Activity deleted" });
      } catch (error) {
        console.error("❌ Error deleting activity:", error);
        return res
          .status(500)
          .json({ error: "Failed to delete activity: " + error.message });
      }
    }

    // ===== NO ROUTE MATCHED =====
    console.error("❌ No route matched:", req.method, pathname);
    return res.status(404).json({
      error: "Route not found",
      method: req.method,
      pathname: pathname,
      message: "No API route matches this request",
    });
  } catch (err) {
    console.error("💥 SERVER ERROR:", err);
    return res.status(500).json({ error: err.message });
  }
}
