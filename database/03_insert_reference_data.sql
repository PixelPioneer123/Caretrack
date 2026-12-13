-- MySQL dump 10.13  Distrib 8.0.37, for Win64 (x86_64)
--
-- Host: localhost    Database: chronic_care_db
-- ------------------------------------------------------
-- Server version	8.0.37

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Dumping data for table `diseases`
--

INSERT INTO `diseases` VALUES (1,'Diabetes','A chronic condition affecting blood glucose regulation.','2026-12-09 13:06:18');
INSERT INTO `diseases` VALUES (2,'Hypertension','A chronic condition characterized by persistently elevated blood pressure.','2026-12-09 13:06:18');

--
-- Dumping data for table `medicines`
--

INSERT INTO `medicines` VALUES (1,'Metformin','Metformin','Glucophage','Antidiabetic','An oral medicine used in the management of type 2 diabetes.','Use only as prescribed by a qualified healthcare professional.','Possible side effects include nausea, diarrhea, and stomach discomfort.','Requires professional assessment, particularly in patients with kidney problems.','2026-12-09 15:57:41','2026-12-09 15:57:41');
INSERT INTO `medicines` VALUES (2,'Glimepiride','Glimepiride','Amaryl','Antidiabetic','An oral medicine used to help manage blood glucose in type 2 diabetes.','Follow the prescribed dose and meal-related instructions.','Possible side effects include low blood glucose, dizziness, and nausea.','May cause hypoglycemia. Follow the healthcare professional\'s instructions.','2026-12-09 15:57:41','2026-12-09 15:57:41');
INSERT INTO `medicines` VALUES (3,'Empagliflozin','Empagliflozin','Jardiance','Antidiabetic','An oral medicine used in the management of type 2 diabetes.','Use according to the prescription and medical advice.','Possible side effects include increased urination and urinary or genital infections.','Requires assessment of kidney function and other relevant health conditions.','2026-12-09 15:57:41','2026-12-09 15:57:41');
INSERT INTO `medicines` VALUES (4,'Insulin Glargine','Insulin Glargine','Lantus','Insulin','A long-acting insulin used to help manage blood glucose.','Administration and dosage must follow the prescribed insulin plan.','Possible side effects include hypoglycemia and injection-site reactions.','Incorrect dosing can cause serious hypoglycemia. Never change the dose without medical advice.','2026-12-09 15:57:41','2026-12-09 15:57:41');
INSERT INTO `medicines` VALUES (5,'Amlodipine','Amlodipine','Norvasc','Antihypertensive','A calcium channel blocker used in the management of high blood pressure.','Use according to the prescribed dosage.','Possible side effects include ankle swelling, dizziness, and headache.','Do not stop or change medication without consulting a healthcare professional.','2026-12-09 15:57:41','2026-12-09 15:57:41');
INSERT INTO `medicines` VALUES (6,'Losartan','Losartan','Cozaar','Antihypertensive','An angiotensin receptor blocker used to manage high blood pressure.','Follow the prescribed dosage and monitoring instructions.','Possible side effects include dizziness and increased potassium levels.','Requires monitoring of kidney function and potassium. Not suitable during pregnancy.','2026-12-09 15:57:41','2026-12-09 15:57:41');
INSERT INTO `medicines` VALUES (7,'Telmisartan','Telmisartan','Micardis','Antihypertensive','An angiotensin receptor blocker used in the management of hypertension.','Use only as prescribed by a healthcare professional.','Possible side effects include dizziness and low blood pressure.','Requires monitoring of kidney function and potassium. Not suitable during pregnancy.','2026-12-09 15:57:41','2026-12-09 15:57:41');
INSERT INTO `medicines` VALUES (8,'Hydrochlorothiazide','Hydrochlorothiazide','Microzide','Diuretic','A thiazide diuretic used in the management of high blood pressure.','Follow the prescribed dosage and monitoring instructions.','Possible side effects include increased urination, dizziness, and electrolyte changes.','May affect sodium and potassium levels. Periodic monitoring may be required.','2026-12-09 15:57:41','2026-12-09 15:57:41');
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-09 23:06:35
