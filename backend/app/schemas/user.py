from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class UserCreate(BaseModel):
  name: str = Field(min_length=1, max_length=100)
  email: EmailStr
  password: str = Field(min_length=8, max_length=128)

  @field_validator("name")
  @classmethod
  def name_must_not_be_blank(cls, value: str) -> str:
      value = value.strip()
      if not value:
          raise ValueError("Nice try. Must add at least one character.")
      return value



class UserRead(BaseModel):
  id: int
  name: str
  email: EmailStr

  model_config = ConfigDict(from_attributes=True)