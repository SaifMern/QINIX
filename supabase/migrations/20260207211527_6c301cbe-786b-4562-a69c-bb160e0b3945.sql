-- Enable realtime for training_quiz_shares so notifications update in real-time
ALTER PUBLICATION supabase_realtime ADD TABLE public.training_quiz_shares;