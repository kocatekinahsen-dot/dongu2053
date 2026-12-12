from fastapi import HTTPException


def not_found(kind: str, ident: object) -> HTTPException:
    return HTTPException(status_code=404, detail={"code": "not_found", "message": f"{kind} bulunamadı: {ident}"})


def invalid(message: str, code: str = "invalid_reference") -> HTTPException:
    return HTTPException(status_code=422, detail={"code": code, "message": message})
