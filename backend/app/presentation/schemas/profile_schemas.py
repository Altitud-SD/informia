from pydantic import BaseModel


class ExtractStyleExampleResponseSchema(BaseModel):
    filename: str
    extracted_text: str
    char_count: int
    truncated: bool
