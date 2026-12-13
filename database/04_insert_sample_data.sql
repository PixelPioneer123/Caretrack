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
-- Dumping data for table `users`
--

INSERT INTO `users` VALUES (1,'Admin User','admin@example.com','11eecee636899469c8f0db8c75282b38a997496a4bf6a2babc77e4480b6f9bea','9800000001','admin','active','2026-12-09 16:12:41','2026-12-09 16:12:41');
INSERT INTO `users` VALUES (2,'Aarav Sharma','aarav@example.com','11eecee636899469c8f0db8c75282b38a997496a4bf6a2babc77e4480b6f9bea','9800000002','patient','active','2026-12-09 16:12:41','2026-12-09 16:12:41');
INSERT INTO `users` VALUES (3,'Sita Adhikari','sita@example.com','11eecee636899469c8f0db8c75282b38a997496a4bf6a2babc77e4480b6f9bea','9800000003','patient','active','2026-12-09 16:12:41','2026-12-09 16:12:41');
INSERT INTO `users` VALUES (4,'Rohan Thapa','rohan@example.com','11eecee636899469c8f0db8c75282b38a997496a4bf6a2babc77e4480b6f9bea','9800000004','patient','active','2026-12-09 16:12:41','2026-12-09 16:12:41');
INSERT INTO `users` VALUES (5,'Maya Gurung','maya@example.com','11eecee636899469c8f0db8c75282b38a997496a4bf6a2babc77e4480b6f9bea','9800000005','patient','active','2026-12-09 16:12:41','2026-12-09 16:12:41');
INSERT INTO `users` VALUES (6,'Nabin Karki','nabin@example.com','11eecee636899469c8f0db8c75282b38a997496a4bf6a2babc77e4480b6f9bea','9800000006','patient','active','2026-12-09 16:12:41','2026-12-09 16:12:41');

--
-- Dumping data for table `patients`
--

INSERT INTO `patients` VALUES (1,2,'1988-04-15','male','A+','Ramesh Sharma','9810000001','Baneshwor, Kathmandu','2026-12-09 16:14:39');
INSERT INTO `patients` VALUES (2,3,'1992-08-22','female','B+','Suresh Adhikari','9810000002','Lalitpur, Nepal','2026-12-09 16:14:39');
INSERT INTO `patients` VALUES (3,4,'1985-02-10','male','O+','Sunita Thapa','9810000003','Pokhara, Nepal','2026-12-09 16:14:39');
INSERT INTO `patients` VALUES (4,5,'1990-11-05','female','AB+','Hari Gurung','9810000004','Chitwan, Nepal','2026-12-09 16:14:39');
INSERT INTO `patients` VALUES (5,6,'1978-06-18','male','O-','Anita Karki','9810000005','Bhaktapur, Nepal','2026-12-09 16:14:39');

--
-- Dumping data for table `patient_diseases`
--

INSERT INTO `patient_diseases` VALUES (1,1,1,'2024-03-15','active','Demo record for diabetes management.','2026-12-09 16:48:24');
INSERT INTO `patient_diseases` VALUES (2,2,2,'2023-08-20','active','Demo record for hypertension management.','2026-12-09 16:48:24');
INSERT INTO `patient_diseases` VALUES (3,3,1,'2022-11-10','active','Demo record for diabetes management.','2026-12-09 16:48:24');
INSERT INTO `patient_diseases` VALUES (4,4,1,'2024-01-05','active','Demo record for diabetes management.','2026-12-09 16:48:24');
INSERT INTO `patient_diseases` VALUES (5,4,2,'2024-02-12','active','Demo record for hypertension management.','2026-12-09 16:48:24');
INSERT INTO `patient_diseases` VALUES (6,5,1,'2021-06-18','active','Demo record for diabetes management.','2026-12-09 16:48:24');
INSERT INTO `patient_diseases` VALUES (7,5,2,'2022-09-25','active','Demo record for hypertension management.','2026-12-09 16:48:24');

--
-- Dumping data for table `drug_interactions`
--


--
-- Dumping data for table `glucose_readings`
--

INSERT INTO `glucose_readings` VALUES (1,1,112.00,'mg/dL','fasting','2026-12-01 07:30:00','Demo fasting reading.','2026-12-09 16:49:55');
INSERT INTO `glucose_readings` VALUES (2,1,165.00,'mg/dL','after_meal','2026-12-01 14:00:00','Demo post-meal reading.','2026-12-09 16:49:55');
INSERT INTO `glucose_readings` VALUES (3,1,125.00,'mg/dL','before_meal','2026-12-02 12:00:00','Demo pre-meal reading.','2026-12-09 16:49:55');
INSERT INTO `glucose_readings` VALUES (4,3,145.00,'mg/dL','fasting','2026-12-01 07:45:00','Demo fasting reading.','2026-12-09 16:49:55');
INSERT INTO `glucose_readings` VALUES (5,3,190.00,'mg/dL','after_meal','2026-12-01 14:15:00','Demo post-meal reading.','2026-12-09 16:49:55');
INSERT INTO `glucose_readings` VALUES (6,4,105.00,'mg/dL','fasting','2026-12-02 07:15:00','Demo fasting reading.','2026-12-09 16:49:55');
INSERT INTO `glucose_readings` VALUES (7,4,155.00,'mg/dL','after_meal','2026-12-02 13:30:00','Demo post-meal reading.','2026-12-09 16:49:55');
INSERT INTO `glucose_readings` VALUES (8,5,135.00,'mg/dL','fasting','2026-12-03 07:00:00','Demo fasting reading.','2026-12-09 16:49:55');
INSERT INTO `glucose_readings` VALUES (9,5,178.00,'mg/dL','after_meal','2026-12-03 14:00:00','Demo post-meal reading.','2026-12-09 16:49:55');
INSERT INTO `glucose_readings` VALUES (10,5,120.00,'mg/dL','bedtime','2026-12-03 21:00:00','Demo bedtime reading.','2026-12-09 16:49:55');

--
-- Dumping data for table `blood_pressure_readings`
--

INSERT INTO `blood_pressure_readings` VALUES (1,2,138,88,78,'2026-12-01 08:00:00','Demo blood pressure reading.','2026-12-09 16:50:57');
INSERT INTO `blood_pressure_readings` VALUES (2,2,135,85,76,'2026-12-02 08:00:00','Demo blood pressure reading.','2026-12-09 16:50:57');
INSERT INTO `blood_pressure_readings` VALUES (3,2,132,84,80,'2026-12-03 08:00:00','Demo blood pressure reading.','2026-12-09 16:50:57');
INSERT INTO `blood_pressure_readings` VALUES (4,4,145,92,82,'2026-12-01 09:00:00','Demo blood pressure reading.','2026-12-09 16:50:57');
INSERT INTO `blood_pressure_readings` VALUES (5,4,142,90,80,'2026-12-02 09:00:00','Demo blood pressure reading.','2026-12-09 16:50:57');
INSERT INTO `blood_pressure_readings` VALUES (6,5,150,95,85,'2026-12-01 07:30:00','Demo blood pressure reading.','2026-12-09 16:50:57');
INSERT INTO `blood_pressure_readings` VALUES (7,5,146,92,83,'2026-12-02 07:30:00','Demo blood pressure reading.','2026-12-09 16:50:57');
INSERT INTO `blood_pressure_readings` VALUES (8,5,140,88,79,'2026-12-03 07:30:00','Demo blood pressure reading.','2026-12-09 16:50:57');
INSERT INTO `blood_pressure_readings` VALUES (9,5,138,86,78,'2026-12-04 07:30:00','Demo blood pressure reading.','2026-12-09 16:50:57');
INSERT INTO `blood_pressure_readings` VALUES (10,5,135,85,77,'2026-12-05 07:30:00','Demo blood pressure reading.','2026-12-09 16:50:57');

--
-- Dumping data for table `medication_records`
--

INSERT INTO `medication_records` VALUES (1,1,1,'500 mg','Twice daily','Oral','2026-11-01',NULL,'Dr. Sharma','Demo prescription. Follow the prescriber instructions.','active','2026-12-09 16:51:38','2026-12-09 16:51:38');
INSERT INTO `medication_records` VALUES (2,1,5,'5 mg','Once daily','Oral','2026-11-05',NULL,'Dr. Sharma','Demo prescription. Follow the prescriber instructions.','active','2026-12-09 16:51:38','2026-12-09 16:51:38');
INSERT INTO `medication_records` VALUES (3,2,6,'50 mg','Once daily','Oral','2026-10-15',NULL,'Dr. Adhikari','Demo prescription. Follow the prescriber instructions.','active','2026-12-09 16:51:38','2026-12-09 16:51:38');
INSERT INTO `medication_records` VALUES (4,3,2,'2 mg','Once daily','Oral','2026-11-10',NULL,'Dr. Thapa','Demo prescription. Follow the prescriber instructions.','active','2026-12-09 16:51:38','2026-12-09 16:51:38');
INSERT INTO `medication_records` VALUES (5,4,1,'500 mg','Twice daily','Oral','2026-11-15',NULL,'Dr. Gurung','Demo prescription. Follow the prescriber instructions.','active','2026-12-09 16:51:38','2026-12-09 16:51:38');
INSERT INTO `medication_records` VALUES (6,5,7,'40 mg','Once daily','Oral','2026-10-20',NULL,'Dr. Karki','Demo prescription. Follow the prescriber instructions.','active','2026-12-09 16:51:38','2026-12-09 16:51:38');

--
-- Dumping data for table `medication_schedules`
--

INSERT INTO `medication_schedules` VALUES (1,1,'08:00:00','Demo morning schedule.',1,'2026-12-09 16:52:33');
INSERT INTO `medication_schedules` VALUES (2,1,'20:00:00','Demo evening schedule.',1,'2026-12-09 16:52:33');
INSERT INTO `medication_schedules` VALUES (3,2,'09:00:00','Demo daily schedule.',1,'2026-12-09 16:52:33');
INSERT INTO `medication_schedules` VALUES (4,3,'08:30:00','Demo daily schedule.',1,'2026-12-09 16:52:33');
INSERT INTO `medication_schedules` VALUES (5,4,'07:30:00','Demo morning schedule.',1,'2026-12-09 16:52:33');
INSERT INTO `medication_schedules` VALUES (6,5,'08:00:00','Demo morning schedule.',1,'2026-12-09 16:52:33');
INSERT INTO `medication_schedules` VALUES (7,5,'20:00:00','Demo evening schedule.',1,'2026-12-09 16:52:33');
INSERT INTO `medication_schedules` VALUES (8,6,'09:00:00','Demo daily schedule.',1,'2026-12-09 16:52:33');

--
-- Dumping data for table `medication_logs`
--

INSERT INTO `medication_logs` VALUES (1,1,'2026-12-01','taken','2026-12-01 08:05:00','Demo dose taken.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (2,1,'2026-12-02','taken','2026-12-02 08:10:00','Demo dose taken.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (3,1,'2026-12-03','missed',NULL,'Demo missed dose.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (4,2,'2026-12-01','taken','2026-12-01 20:15:00','Demo dose taken.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (5,2,'2026-12-02','skipped',NULL,'Demo skipped dose.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (6,3,'2026-12-01','taken','2026-12-01 09:05:00','Demo dose taken.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (7,4,'2026-12-01','missed',NULL,'Demo missed dose.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (8,4,'2026-12-02','taken','2026-12-02 08:35:00','Demo dose taken.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (9,5,'2026-12-01','taken','2026-12-01 07:40:00','Demo dose taken.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (10,6,'2026-12-01','taken','2026-12-01 08:10:00','Demo dose taken.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (11,7,'2026-12-01','missed',NULL,'Demo missed dose.','2026-12-09 16:53:10');
INSERT INTO `medication_logs` VALUES (12,8,'2026-12-01','taken','2026-12-01 09:10:00','Demo dose taken.','2026-12-09 16:53:10');

--
-- Dumping data for table `health_reports`
--

INSERT INTO `health_reports` VALUES (1,1,'glucose','Aarav - Glucose Summary','Demo summary of fasting and post-meal glucose readings.','2026-12-01','2026-12-03','2026-12-09 16:55:15');
INSERT INTO `health_reports` VALUES (2,3,'glucose','Rohan - Glucose Summary','Demo summary of recorded glucose measurements.','2026-12-01','2026-12-03','2026-12-09 16:55:15');
INSERT INTO `health_reports` VALUES (3,5,'blood_pressure','Nabin - Blood Pressure Summary','Demo summary of blood pressure readings over the reporting period.','2026-12-01','2026-12-05','2026-12-09 16:55:15');
INSERT INTO `health_reports` VALUES (4,2,'blood_pressure','Sita - Blood Pressure Summary','Demo summary of recorded blood pressure measurements.','2026-12-01','2026-12-03','2026-12-09 16:55:15');
INSERT INTO `health_reports` VALUES (5,1,'medication_adherence','Aarav - Medication Adherence','Demo report showing taken, missed, and skipped medication logs.','2026-12-01','2026-12-03','2026-12-09 16:55:15');
INSERT INTO `health_reports` VALUES (6,4,'medication_adherence','Maya - Medication Adherence','Demo report summarizing medication schedule records.','2026-12-01','2026-12-03','2026-12-09 16:55:15');
INSERT INTO `health_reports` VALUES (7,5,'overall_health','Nabin - Overall Health Summary','Demo overview combining glucose, blood pressure, and medication information.','2026-12-01','2026-12-05','2026-12-09 16:55:15');

--
-- Dumping data for table `safety_alerts`
--

INSERT INTO `safety_alerts` VALUES (1,1,NULL,'missed_medication','moderate','Demo alert: A scheduled medication dose was marked as missed.','unread','2026-12-09 16:56:28',NULL);
INSERT INTO `safety_alerts` VALUES (2,2,NULL,'general_warning','low','Demo reminder: Keep your health readings updated regularly.','unread','2026-12-09 16:56:28',NULL);
INSERT INTO `safety_alerts` VALUES (3,4,NULL,'dosage_warning','high','Demo alert: Please verify medication dosage details with the prescribing healthcare professional.','unread','2026-12-09 16:56:28',NULL);
INSERT INTO `safety_alerts` VALUES (4,5,NULL,'missed_medication','moderate','Demo alert: Review your medication schedule and update any missed-dose records.','read','2026-12-09 16:56:28',NULL);
INSERT INTO `safety_alerts` VALUES (5,3,NULL,'general_warning','low','Demo reminder: Review your recorded glucose measurements regularly.','resolved','2026-12-09 16:56:28',NULL);

--
-- Dumping data for table `admin_activity_logs`
--

INSERT INTO `admin_activity_logs` VALUES (1,1,'CREATE','patients',1,'Demo: Admin created a patient record.','127.0.0.1','2026-12-09 16:57:45');
INSERT INTO `admin_activity_logs` VALUES (2,1,'UPDATE','patients',2,'Demo: Admin updated patient information.','127.0.0.1','2026-12-09 16:57:45');
INSERT INTO `admin_activity_logs` VALUES (3,1,'CREATE','medicines',1,'Demo: Admin added a medicine record.','127.0.0.1','2026-12-09 16:57:45');
INSERT INTO `admin_activity_logs` VALUES (4,1,'UPDATE','medication_records',1,'Demo: Admin updated a medication record.','127.0.0.1','2026-12-09 16:57:45');
INSERT INTO `admin_activity_logs` VALUES (5,1,'CREATE','health_reports',1,'Demo: Admin generated a health report.','127.0.0.1','2026-12-09 16:57:45');
INSERT INTO `admin_activity_logs` VALUES (6,1,'UPDATE','safety_alerts',1,'Demo: Admin updated an alert status.','127.0.0.1','2026-12-09 16:57:45');
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-09 23:08:34
