UPDATE bank SET 
  user_address = LOWER(user_address),
  token_address = LOWER(token_address);

ALTER TABLE bank ADD CONSTRAINT check_user_address_lowercase 
  CHECK (user_address = LOWER(user_address));
ALTER TABLE bank ADD CONSTRAINT check_token_address_lowercase 
  CHECK (token_address = LOWER(token_address)); 