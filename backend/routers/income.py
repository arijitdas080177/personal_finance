from datetime import date
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import extract, func
from sqlalchemy.orm import Session

from database import get_db
from models import Income
from schemas import IncomeCreate, IncomeRead, SummaryResponse, MonthlySummary, CategorySummary

router = APIRouter(prefix="/income", tags=["income"])


@router.get("", response_model=list[IncomeRead])
def list_income(
    month: Optional[int] = None,
    year: Optional[int] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Income)
    if year:
        query = query.filter(extract("year", Income.date) == year)
    if month:
        query = query.filter(extract("month", Income.date) == month)
    return query.order_by(Income.date.desc()).all()


@router.post("", response_model=IncomeRead, status_code=201)
def create_income(payload: IncomeCreate, db: Session = Depends(get_db)):
    entry = Income(**payload.model_dump())
    db.add(entry)
    db.commit()
    db.refresh(entry)
    return entry


@router.delete("/{income_id}", status_code=204)
def delete_income(income_id: int, db: Session = Depends(get_db)):
    entry = db.query(Income).filter(Income.id == income_id).first()
    if not entry:
        raise HTTPException(status_code=404, detail="Income entry not found")
    db.delete(entry)
    db.commit()


@router.get("/summary", response_model=SummaryResponse)
def get_summary(year: Optional[int] = None, db: Session = Depends(get_db)):
    current_year = year or date.today().year

    monthly_rows = (
        db.query(
            func.strftime("%Y-%m", Income.date).label("month"),
            func.sum(Income.amount).label("total"),
        )
        .filter(extract("year", Income.date) == current_year)
        .group_by("month")
        .order_by("month")
        .all()
    )

    category_rows = (
        db.query(Income.category, func.sum(Income.amount).label("total"))
        .filter(extract("year", Income.date) == current_year)
        .group_by(Income.category)
        .all()
    )

    return SummaryResponse(
        by_month=[MonthlySummary(month=r.month, total=r.total) for r in monthly_rows],
        by_category=[CategorySummary(category=r.category, total=r.total) for r in category_rows],
    )
