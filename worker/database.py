"""
Database operations for generation job management.
"""
import logging
from typing import Optional, List, Dict, Any
from datetime import datetime
from supabase import create_client, Client
from config import Config

logger = logging.getLogger(__name__)


class DatabaseClient:
    """Client for database operations."""
    
    def __init__(self):
        """Initialize Supabase client."""
        self.client: Client = create_client(
            Config.SUPABASE_URL,
            Config.SUPABASE_SERVICE_KEY
        )
    
    def get_queued_jobs(self, limit: int = 1) -> List[Dict[str, Any]]:
        """
        Get queued generation jobs.
        
        Args:
            limit: Maximum number of jobs to fetch
            
        Returns:
            List of generation job records
        """
        try:
            response = self.client.table("generations") \
                .select("*") \
                .eq("status", "queued") \
                .order("created_at", desc=False) \
                .limit(limit) \
                .execute()
            
            logger.info(f"Found {len(response.data)} queued jobs")
            return response.data
        except Exception as e:
            logger.error(f"Error fetching queued jobs: {e}")
            return []
    
    def update_job_status(
        self,
        job_id: str,
        status: str,
        error_message: Optional[str] = None,
        started_at: Optional[datetime] = None,
        completed_at: Optional[datetime] = None
    ) -> bool:
        """
        Update generation job status.
        
        Args:
            job_id: Generation job ID
            status: New status (queued, processing, completed, failed)
            error_message: Error message if failed
            started_at: Processing start time
            completed_at: Processing completion time
            
        Returns:
            True if update successful
        """
        try:
            update_data = {"status": status}
            
            if error_message:
                update_data["error_message"] = error_message
            if started_at:
                update_data["started_at"] = started_at.isoformat()
            if completed_at:
                update_data["completed_at"] = completed_at.isoformat()
            
            self.client.table("generations") \
                .update(update_data) \
                .eq("id", job_id) \
                .execute()
            
            logger.info(f"Updated job {job_id} status to {status}")
            return True
        except Exception as e:
            logger.error(f"Error updating job status: {e}")
            return False
    
    def complete_job(
        self,
        job_id: str,
        result_url: str,
        thumbnail_url: str,
        processing_time_seconds: int
    ) -> bool:
        """
        Mark job as completed with results.
        
        Args:
            job_id: Generation job ID
            result_url: URL to generated image
            thumbnail_url: URL to thumbnail
            processing_time_seconds: Time taken to process
            
        Returns:
            True if update successful
        """
        try:
            self.client.table("generations") \
                .update({
                    "status": "completed",
                    "result_url": result_url,
                    "thumbnail_url": thumbnail_url,
                    "processing_time_seconds": processing_time_seconds,
                    "completed_at": datetime.utcnow().isoformat()
                }) \
                .eq("id", job_id) \
                .execute()
            
            logger.info(f"Completed job {job_id} in {processing_time_seconds}s")
            return True
        except Exception as e:
            logger.error(f"Error completing job: {e}")
            return False
    
    def fail_job(self, job_id: str, error_message: str) -> bool:
        """
        Mark job as failed.
        
        Args:
            job_id: Generation job ID
            error_message: Error description
            
        Returns:
            True if update successful
        """
        try:
            self.client.table("generations") \
                .update({
                    "status": "failed",
                    "error_message": error_message,
                    "completed_at": datetime.utcnow().isoformat()
                }) \
                .eq("id", job_id) \
                .execute()
            
            logger.error(f"Failed job {job_id}: {error_message}")
            return True
        except Exception as e:
            logger.error(f"Error failing job: {e}")
            return False
    
    def get_upload(self, upload_id: str) -> Optional[Dict[str, Any]]:
        """
        Get upload record.
        
        Args:
            upload_id: Upload ID
            
        Returns:
            Upload record or None
        """
        try:
            response = self.client.table("uploads") \
                .select("*") \
                .eq("id", upload_id) \
                .single() \
                .execute()
            
            return response.data
        except Exception as e:
            logger.error(f"Error fetching upload: {e}")
            return None
    
    def get_model(self, model_id: str) -> Optional[Dict[str, Any]]:
        """
        Get AI model record.
        
        Args:
            model_id: Model ID
            
        Returns:
            Model record or None
        """
        try:
            response = self.client.table("ai_models") \
                .select("*") \
                .eq("id", model_id) \
                .single() \
                .execute()
            
            return response.data
        except Exception as e:
            logger.error(f"Error fetching model: {e}")
            return None
    
    def get_pose(self, pose_id: str) -> Optional[Dict[str, Any]]:
        """
        Get pose record.
        
        Args:
            pose_id: Pose ID
            
        Returns:
            Pose record or None
        """
        try:
            response = self.client.table("poses") \
                .select("*") \
                .eq("id", pose_id) \
                .single() \
                .execute()
            
            return response.data
        except Exception as e:
            logger.error(f"Error fetching pose: {e}")
            return None
    
    def deduct_credits(self, user_id: str, amount: int = 1) -> bool:
        """
        Deduct credits from user account (atomic operation).
        
        Args:
            user_id: User ID
            amount: Number of credits to deduct
            
        Returns:
            True if deduction successful
        """
        try:
            # Use RPC for atomic credit deduction
            self.client.rpc("deduct_credits", {
                "user_id": user_id,
                "amount": amount
            }).execute()
            
            logger.info(f"Deducted {amount} credits from user {user_id}")
            return True
        except Exception as e:
            logger.error(f"Error deducting credits: {e}")
            return False
