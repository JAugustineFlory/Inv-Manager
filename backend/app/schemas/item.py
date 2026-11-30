from pydantic import BaseModel, ConfigDict, Field




class ItemRead(BaseModel):
  id: int
  name: str
  description: str | None
  quantity: int

  model_config = ConfigDict(from_attributes=True)
