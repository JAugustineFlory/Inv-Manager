from typing import Self

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class ItemCreate(BaseModel):
  name: str = Field(min_length=1, max_length=200)
  description: str | None = None
  quantity: int = Field(ge=0)

  @field_validator("name")
  @classmethod
  def clean_name(cls, value: str) -> str:
    value = value.strip()
    if not value:
        raise ValueError("Name must contain at least one non-space character.")
    return value


class ItemPatch(BaseModel):
   name: str | None = Field(default=None, min_length=1, max_length=200)
   description: str | None = None
   quantity: int | None = Field(default=None, ge=0)

   @model_validator(mode="after")
   def validate_patch(self) -> Self:
      if not self.model_fields_set:
         raise ValueError("Nothing entered. Enter a value to update.")

      if "name" in self.model_fields_set:
         if self.name is None or not self.name.strip():
            raise ValueError("Name cannot be blank.")
         self.name = self.name.strip()

      if "quantity" in self.model_fields_set and self.quantity is None:
         raise ValueError("Quantity cannot be null.")

      return self

class ItemRead(BaseModel):
  id: int
  name: str
  description: str | None
  quantity: int

  model_config = ConfigDict(from_attributes=True)
