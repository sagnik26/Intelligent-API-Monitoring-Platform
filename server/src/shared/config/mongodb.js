import mongoose from "mongoose";
import config from "./index.js";
import logger from "./logger.js";

/**
 * MongoDB Database Manager
 * Handles the connection and disconnection of the MongoDB database
 * Provides a connection object for further operations
 */
class MongoDBConnection {
  constructor() {
    this.connection = null;
  }

  /**
   * Connect to the MongoDB database
   * @returns {Promise<mongoose.Connection>} The MongoDB connection object
   */
  async connect() {
    try {
      if (this.connection) {
        return this.connection;
        logger.info("MongoDB already connected");
      }

      this.connection = await mongoose.connect(config.mongo.uri, {
        dbName: config.mongo.dbName,
      });

      logger.info(`Connected to MongoDB: ${config.mongo.uri}`);

      this.connection = mongoose.connection;

      this.connection.on("error", (error) => {
        logger.error(`MongoDB connection error: ${error.message}`);
      });

      this.connection.on("disconnected", () => {
        logger.error("MongoDB disconnected");
      });

      return this.connection;
    } catch (error) {
      logger.error(`Failed to connect to MongoDB: ${error.message}`);
      throw error;
    }
  }

  /**
   * Disconnect from the MongoDB database
   */
  async disconnect() {
    try {
      if (this.connection) {
        await mongoose.disconnect();
        this.connection = null;
        logger.info("MongoDB disconnected");
      }
    } catch (error) {
      logger.error(`Failed to disconnect from MongoDB: ${error.message}`);
      throw error;
    }
  }

  /**
   * Get the active connection
   * @returns {mongoose.Connection}
   */
  getConnection() {
    return this.connection;
  }
}

export default new MongoDBConnection();
