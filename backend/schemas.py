from datetime import date, datetime
from typing import Optional
from pydantic import BaseModel, field_validator


class IncomeCreate(BaseModel):
    amount: float
    source: str
    category: str = "General"
    date: date
    notes: Optional[str] = None

    @field_validator("amount")
    @classmethod
    def amount_must_be_positive(cls, v):
        if v <= 0:
            raise ValueError("amount must be positive")
        return v


class IncomeRead(BaseModel):
    id: int
    amount: float
    source: str
    category: str
    date: date
    notes: Optional[str]
    created_at: datetime

    model_config = {"from_attributes": True}


class MonthlySummary(BaseModel):
    month: str
    total: float


class CategorySummary(BaseModel):
    category: str
    total: float


class SummaryResponse(BaseModel):
    by_month: list[MonthlySummary]
    by_category: list[CategorySummary]
